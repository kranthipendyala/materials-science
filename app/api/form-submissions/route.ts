// Generic form intake. The upstream write is a never-fail cascade
// apicdbms → CMS → local dead-letter: the apicdbms Form API is the primary
// store, the CMS write (which also dedups resubmits) the fallback, and the
// dead-letter store the last resort. Previously a CMS outage returned 500 and
// the submission was lost. The response carries `saved_via` so the tier is
// observable, and any non-apicdbms tier raises a global Teams alert.
// See docs/FORMS-INTEGRATION-SISTER-SITES.md in nursing-next-ranjith.

import { NextRequest, NextResponse, after } from "next/server";
import { getFormIds } from "@/lib/cms";
import { upsertFormSubmission } from "@/lib/form-dedup";
import { submitToFormsApi, formsApiType } from "@/lib/forms-api";
import { saveFailedSubmission } from "@/lib/failed-submission-store";
import { deleteTryingForm } from "@/lib/trying-forms";
import { sendAdminEmail, getTeamName } from "@/lib/email/send";
import {
  contactTemplate,
  brochureTemplate,
  sponsorTemplate,
  subscriberTemplate,
  signupTemplate,
} from "@/lib/email/templates";
import {
  webhookGenericForm,
  webhookSubscribe,
  webhookSignup,
  sendTeamsNotification,
  sendGlobalTeamsNotification,
  TEAMS_LABELS,
} from "@/lib/webhook";
import { logFormError } from "@/lib/form-log";

export async function POST(req: NextRequest) {
  try {
    const { form_type, ...fields } = await req.json();

    if (!form_type) {
      return NextResponse.json({ success: false, message: "form_type is required" }, { status: 400 });
    }

    // subscriber only requires email; signup requires email + names
    const skipValidation = ["subscriber", "signup_for_updates"].includes(form_type);
    if (!skipValidation) {
      const required = ["name", "email", "phone", "country"];
      const missing = required.filter((f) => !fields[f]?.toString().trim());
      if (missing.length > 0) {
        return NextResponse.json({ success: false, message: `Missing fields: ${missing.join(", ")}` }, { status: 400 });
      }
    }

    const logBase = { form_type, pc_id: fields.pc_id, conference_id: fields.conference_id, email: fields.email };

    // CMS only accepts a fixed enum of form_type segments; signup_for_updates
    // maps to the "signup" segment server-side.
    const cmsFormType = form_type === "signup_for_updates" ? "signup" : form_type;

    // ── Never-fail cascade: apicdbms → CMS → local dead-letter ──
    let finalResult: unknown;
    let savedVia: "apicdbms" | "cms" | "local";
    try {
      finalResult = await submitToFormsApi(form_type, fields);
      savedVia = "apicdbms";
    } catch (apiErr) {
      await logFormError({
        ...logBase,
        action: "failed",
        error_message: String(apiErr),
        error_code: "FORMS_API_FAILED",
        request_payload: fields,
        notes: "apicdbms failed; falling back to CMS",
      }).catch(() => {});
      try {
        finalResult = await upsertFormSubmission(`/form-submissions/${cmsFormType}`, fields);
        savedVia = "cms";
      } catch (cmsErr) {
        await logFormError({
          ...logBase,
          action: "failed",
          error_message: String(cmsErr),
          error_code: "CMS_FALLBACK_FAILED",
          request_payload: fields,
          notes: "CMS fallback failed; storing in dead-letter",
        }).catch(() => {});
        await saveFailedSubmission({
          form_type,
          api_form_type: formsApiType(form_type),
          fields,
          api_error: String(apiErr),
          cms_error: String(cmsErr),
        });
        savedVia = "local";
        finalResult = { stored: "local" };
      }
    }

    // Run email, Teams, webhook in background after response is sent
    after(async () => {
      const tasks: Promise<unknown>[] = [
        sendEmailForFormType(form_type, fields).catch((err) => {
          console.error(`Email failed for ${form_type}:`, err);
          logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "EMAIL_FAILED", request_payload: fields, notes: `Email notification failed for ${form_type}` });
        }),
        sendTeamsNotification(TEAMS_LABELS[form_type] || form_type, fields).catch((err) => {
          console.error(`Teams failed for ${form_type}:`, err);
          logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "TEAMS_FAILED", request_payload: fields, notes: `Teams notification failed for ${form_type}` });
        }),
        sendCmsWebhookForFormType(form_type, fields).catch((err) => {
          console.error(`CMS webhook failed for ${form_type}:`, err);
          logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "CMS_WEBHOOK_FAILED", request_payload: fields, notes: `CMS webhook failed for ${form_type}` });
        }),
      ];

      // The form is submitted for real now, so retire its draft — the trying
      // records must only hold abandoned/in-progress entries. Keyed by email
      // so it works even when the browser that started the draft never came
      // back. Idempotent server-side; a miss is a no-op.
      //
      // The ids MUST come from getFormIds(), not from the client payload: the
      // capture side (/api/trying-forms) keys the row on exactly these values,
      // so anything else silently fails to match and the draft is never
      // retired. Pages are statically prerendered and ship whatever
      // conference_id was current at build time — including the `?? 0`
      // fallback, which the backend rejects outright.
      tasks.push(
        (async () => {
          const { pcId, conferenceId } = await getFormIds();
          return deleteTryingForm({
            pc_id: pcId,
            conference_id: conferenceId,
            email: String(fields.email ?? "").trim().toLowerCase(),
            form_type: formsApiType(form_type),
          });
        })().catch(() => false),
      );

      // Fallback alert on the shared cross-conference channel — this is how an
      // apicdbms outage becomes visible instead of silently degrading.
      if (savedVia !== "apicdbms") {
        const destination =
          savedVia === "cms"
            ? "CMS fallback (primary API down)"
            : "LOCAL dead-letter (primary API + CMS down)";
        tasks.push(
          sendGlobalTeamsNotification(
            `⚠️ Fallback save → ${destination} — ${TEAMS_LABELS[form_type] || form_type}`,
            { ...fields, saved_via: savedVia, destination },
          ).catch(() => {}),
        );
      }

      await Promise.allSettled(tasks);
    });

    return NextResponse.json({ success: true, data: finalResult, saved_via: savedVia });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Submission failed";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

async function sendCmsWebhookForFormType(formType: string, fields: Record<string, string>) {
  switch (formType) {
    case "contact":
    case "enquiry":
      return webhookGenericForm("contact", fields);
    case "getintouch":
      return webhookGenericForm("getintouch", fields);
    case "brochure":
      return webhookGenericForm("brochure", fields);
    case "sponsor":
      return webhookGenericForm("sponsor", fields);
    case "subscriber":
      return webhookSubscribe(fields);
    case "signup_for_updates":
      return webhookSignup(fields);
    default:
      return;
  }
}

async function sendEmailForFormType(formType: string, fields: Record<string, string>) {
  const teamName = await getTeamName();

  let template: { subject: string; html: string } | null = null;

  switch (formType) {
    case "contact":
    case "enquiry":
    case "getintouch":
      template = contactTemplate({
        name: fields.name || "",
        email: fields.email || "",
        phone: fields.phone || "",
        country: fields.country || "",
        message: fields.message || "",
      }, teamName);
      break;

    case "brochure":
      template = brochureTemplate({
        name: fields.name || "",
        email: fields.email || "",
        phone: fields.phone || "",
        country: fields.country || "",
        message: fields.message || "",
      }, teamName);
      break;

    case "sponsor":
      template = sponsorTemplate({
        name: fields.name || "",
        email: fields.email || "",
        phone: fields.phone || "",
        country: fields.country || "",
        message: fields.message || "",
      }, teamName);
      break;

    case "subscriber":
      template = subscriberTemplate({
        email: fields.email || "",
      }, teamName);
      break;

    case "signup_for_updates":
      template = signupTemplate({
        email: fields.email || fields.sign_email || "",
        first_name: fields.first_name || "",
        last_name: fields.last_name || "",
      }, teamName);
      break;

    default:
      return;
  }

  if (template) {
    await sendAdminEmail(template);
  }
}
