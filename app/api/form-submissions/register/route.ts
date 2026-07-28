import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { cmsPut, getFormIds } from "@/lib/cms";
import { upsertFormSubmission } from "@/lib/form-dedup";
import { submitToFormsApi, updateFormsApiPaymentStatus } from "@/lib/forms-api";
import { saveFailedSubmission } from "@/lib/failed-submission-store";
import { deleteTryingForm } from "@/lib/trying-forms";
import { sendAdminEmail, getTeamName } from "@/lib/email/send";
import { registerTemplate, paymentReceivedTemplate, paymentFailedTemplate } from "@/lib/email/templates";
import { webhookRegister, webhookPaymentStatus, sendTeamsNotification, sendGlobalTeamsNotification } from "@/lib/webhook";
import { logFormError } from "@/lib/form-log";

export async function POST(req: NextRequest) {
  try {
    const fields = await req.json();

    const required = ["name", "email", "phone", "country", "title", "participation_type"];
    const missing = required.filter((f) => !fields[f]?.toString().trim());
    if (missing.length > 0) {
      return NextResponse.json({ success: false, message: `Missing fields: ${missing.join(", ")}` }, { status: 400 });
    }

    const logBase = { form_type: "register", pc_id: fields.pc_id, conference_id: fields.conference_id, email: fields.email };

    // ── Never-fail cascade: apicdbms → CMS → local dead-letter ──
    // The apicdbms tier needs its own column names, so remap for it only; the
    // CMS fallback keeps the field names it already understands.
    // `registration_type` is required there, and the money columns are DECIMAL
    // — this site already sends numbers, but the names differ.
    const apiFields = {
      ...fields,
      registration_type: fields.registration_type || fields.participation_type || "",
      registration_price: Number(fields.registration_fee_per_participant) || 0,
      num_participants: Number(fields.participants) || 1,
      total_amount: Number(fields.total_price) || 0,
    };

    let finalResult: { payment_url?: string; web_token?: string } | unknown;
    let savedVia: "apicdbms" | "cms" | "local";
    try {
      finalResult = await submitToFormsApi<{ web_token?: string }>("register", apiFields);
      savedVia = "apicdbms";
    } catch (apiErr) {
      await logFormError({
        ...logBase, action: "failed", error_message: String(apiErr),
        error_code: "FORMS_API_FAILED", request_payload: apiFields,
        notes: "apicdbms failed; falling back to CMS",
      }).catch(() => {});
      try {
        finalResult = await upsertFormSubmission<{ payment_url?: string }>("/form-submissions/register", fields);
        savedVia = "cms";
      } catch (cmsErr) {
        await logFormError({
          ...logBase, action: "failed", error_message: String(cmsErr),
          error_code: "CMS_FALLBACK_FAILED", request_payload: apiFields,
          notes: "CMS fallback failed; storing in dead-letter",
        }).catch(() => {});
        await saveFailedSubmission({
          form_type: "register", api_form_type: "register", fields: apiFields,
          api_error: String(apiErr), cms_error: String(cmsErr),
        });
        savedVia = "local";
        finalResult = { stored: "local" };
      }
    }

    // The CRM keys this registration on `web_token || register_id`, and the
    // payment-status update later must address the SAME key. apicdbms issues a
    // real web_token but has no register_id column, so unless it is handed to
    // the CRM here the record is filed under register_id and the post-payment
    // update can never match it — leaving a paid registration showing as still
    // in progress.
    const resultRef = ((finalResult as { data?: Record<string, unknown> })?.data ??
      finalResult) as { web_token?: string } | undefined;
    const crmFields: Record<string, unknown> = { ...fields };
    if (resultRef?.web_token) crmFields.web_token = resultRef.web_token;

    // Run email, Teams, webhook in background after response is sent
    after(async () => {
      const tasks: Promise<unknown>[] = [
        (async () => {
          try {
            const teamName = await getTeamName();
            const template = registerTemplate({
              name: fields.name || "",
              title: fields.title || "",
              email: fields.email || "",
              alt_email: fields.alt_email || "",
              phone: fields.phone || "",
              whatsapp: fields.whatsapp || "",
              institution: fields.institution || "",
              country: fields.country || "",
              participation_type: fields.participation_type || "",
              registration_price: Number(fields.registration_fee_per_participant) || 0,
              participants: Number(fields.participants) || 1,
              accommodation_label: fields.accommodation_label || "",
              accommodation_price: Number(fields.accommodation_price) || 0,
              accompanying_count: Number(fields.accompanying_count) || 0,
              accompanying_price_each: Number(fields.accompanying_price_each) || 0,
              total_price: Number(fields.total_price) || 0,
              payment_type: fields.payment_type || "",
            }, teamName);
            await sendAdminEmail(template);
          } catch (err) {
            console.error("Email failed for register:", err);
            logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "EMAIL_FAILED", request_payload: fields, notes: "Email notification failed for register" });
          }
        })(),
        sendTeamsNotification("New Registration", fields as Record<string, string>).catch((err) => {
          console.error("Teams failed for register:", err);
          logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "TEAMS_FAILED", request_payload: fields, notes: "Teams notification failed for register" });
        }),
        webhookRegister(crmFields as Record<string, string | number>).catch((err) => {
          console.error("CMS webhook failed for register:", err);
          logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "CMS_WEBHOOK_FAILED", request_payload: fields, notes: "CMS webhook failed for register" });
        }),
      ];

      // Registration is submitted for real now — retire its draft. The ids
      // come from getFormIds(), matching the key /api/trying-forms captured
      // under; the client payload can carry a stale prerendered value that
      // never matches. See the note in ../route.ts.
      tasks.push(
        (async () => {
          const { pcId, conferenceId } = await getFormIds();
          return deleteTryingForm({
            pc_id: pcId,
            conference_id: conferenceId,
            email: String(fields.email ?? "").trim().toLowerCase(),
            form_type: "register",
          });
        })().catch(() => false),
      );

      if (savedVia !== "apicdbms") {
        const destination =
          savedVia === "cms"
            ? "CMS fallback (primary API down)"
            : "LOCAL dead-letter (primary API + CMS down)";
        tasks.push(
          sendGlobalTeamsNotification(
            `⚠️ Fallback save → ${destination} — New Registration`,
            { ...(fields as Record<string, string>), saved_via: savedVia, destination },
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

export async function PUT(req: NextRequest) {
  try {
    const fields = await req.json();

    const required = ["name", "email", "form_type", "id"];
    const missing = required.filter((f) => !fields[f]?.toString().trim());
    if (missing.length > 0) {
      return NextResponse.json({ success: false, message: `Missing fields: ${missing.join(", ")}` }, { status: 400 });
    }

    const id = fields.id;

    const isSuccess = fields.payment_status === "completed" || fields.pay_status === "1";
    const isFailed = fields.payment_status === "failed" || fields.pay_status === "0";

    // Normalise pay_status / pay_type into the CMS document so the backend
    // can query by these canonical fields regardless of what the client sent.
    const resolvedPayType = fields.payment_type || fields.pay_type || fields.payment_gateway || "";
    if (isSuccess || isFailed) {
      fields.pay_status = isSuccess ? "1" : "0";
      fields.pay_type = resolvedPayType;
    }

    // Primary: apicdbms POST /payment-status, identified by id or web_token.
    // NEVER re-POST to /submit to update — a resubmit carrying an existing
    // web_token returns "Duplicate submission" and silently does not update.
    // Falls back to the CMS doc update, which is where the record lives when
    // the POST above landed on the CMS tier.
    let result: unknown;
    try {
      result = await updateFormsApiPaymentStatus({
        id,
        web_token: fields.web_token || undefined,
        payment_status: isSuccess ? "completed" : isFailed ? "failed" : fields.payment_status,
        pay_status: fields.pay_status ?? (isSuccess ? "1" : isFailed ? "0" : undefined),
        transaction_id: fields.transaction_id,
        payment_type: resolvedPayType,
      });
    } catch (apiErr) {
      console.warn("[register PUT] apicdbms payment-status failed; trying CMS:", apiErr);
      result = await cmsPut(`/form-submissions/doc/${id}`, fields);
    }

    if (isSuccess || isFailed) {
      const payLogBase = { form_type: "payment_status", pc_id: fields.pc_id, conference_id: fields.conference_id, email: fields.email };
      const paymentFields = {
        pay_status: isSuccess ? "1" : "0",
        pay_type: resolvedPayType,
        web_token: fields.register_id || fields.web_token || String(id),
        transaction_id: fields.transaction_id || "",
        email: fields.email || "",
        name: fields.name || "",
        amount: fields.total_price || fields.amount || "",
        currency: fields.currency || "USD",
        pc_id: fields.pc_id || "",
        conference_id: fields.conference_id || "",
        register_id: fields.register_id || String(id),
      };

      // Run in background after response is sent
      after(async () => {
        await Promise.allSettled([
          (async () => {
            try {
              const teamName = await getTeamName();
              const template = isSuccess
                ? paymentReceivedTemplate({
                    gateway: paymentFields.pay_type,
                    transaction_id: paymentFields.transaction_id,
                    amount: Number(fields.total_price) || undefined,
                    currency: fields.currency || "USD",
                    name: fields.name || "",
                    email: fields.email || "",
                    registration_id: String(id),
                  }, teamName)
                : paymentFailedTemplate({
                    gateway: paymentFields.pay_type,
                    transaction_id: paymentFields.transaction_id,
                    name: fields.name || "",
                    email: fields.email || "",
                    registration_id: String(id),
                  }, teamName);
              await sendAdminEmail(template);
            } catch (err) {
              console.error("Email failed for payment status:", err);
              logFormError({ ...payLogBase, action: "failed", error_message: String(err), error_code: "EMAIL_FAILED", request_payload: fields, notes: "Payment status email failed" });
            }
          })(),
          sendTeamsNotification("Payment " + (isSuccess ? "Received" : "Failed"), {
            gateway: paymentFields.pay_type,
            transaction_id: paymentFields.transaction_id,
            status: isSuccess ? "Successful" : "Failed",
          }).catch((err) => {
            console.error("Teams failed for payment status:", err);
            logFormError({ ...payLogBase, action: "failed", error_message: String(err), error_code: "TEAMS_FAILED", request_payload: fields, notes: "Payment status Teams notification failed" });
          }),
          webhookPaymentStatus(paymentFields).catch((err) => {
            console.error("CMS webhook failed for payment status:", err);
            logFormError({ ...payLogBase, action: "failed", error_message: String(err), error_code: "CMS_WEBHOOK_FAILED", request_payload: fields, notes: "Payment status CMS webhook failed" });
          }),
        ]);
      });
    }

    return NextResponse.json({ success: true, data: result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Update failed";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
