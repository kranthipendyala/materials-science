import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { cmsPut } from "@/lib/cms";
import { upsertFormSubmission } from "@/lib/form-dedup";
import { sendAdminEmail, getTeamName } from "@/lib/email/send";
import { registerTemplate, paymentReceivedTemplate, paymentFailedTemplate } from "@/lib/email/templates";
import { webhookRegister, webhookPaymentStatus, sendTeamsNotification } from "@/lib/webhook";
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

    // Submit to CMS first (response drives frontend — must be fast)
    const finalResult = await upsertFormSubmission<{ payment_url?: string }>("/form-submissions/register", fields);

    // Run email, Teams, webhook in background after response is sent
    after(async () => {
      await Promise.allSettled([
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
        webhookRegister(fields).catch((err) => {
          console.error("CMS webhook failed for register:", err);
          logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "CMS_WEBHOOK_FAILED", request_payload: fields, notes: "CMS webhook failed for register" });
        }),
      ]);
    });

    return NextResponse.json({ success: true, data: finalResult });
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

    const result = await cmsPut(`/form-submissions/doc/${id}`, fields);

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
