import { NextRequest, NextResponse, after } from "next/server";
import { upsertFormSubmission } from "@/lib/form-dedup";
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

    // Submit to CMS first (response drives frontend — must be fast).
    // CMS only accepts a fixed enum of form_type segments; signup_for_updates
    // maps to the "signup" segment server-side.
    const cmsFormType = form_type === "signup_for_updates" ? "signup" : form_type;
    const finalResult = await upsertFormSubmission(`/form-submissions/${cmsFormType}`, fields);

    // Run email, Teams, webhook in background after response is sent
    after(async () => {
      await Promise.allSettled([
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
      ]);
    });

    return NextResponse.json({ success: true, data: finalResult });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Submission failed";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

async function sendCmsWebhookForFormType(formType: string, fields: Record<string, string>) {
  switch (formType) {
    case "contact":
    case "enquiry":
    case "getintouch":
      return webhookGenericForm("contact", fields);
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
