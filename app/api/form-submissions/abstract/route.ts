import { NextRequest, NextResponse, after } from "next/server";
import { upsertFormSubmission } from "@/lib/form-dedup";
import { sendAdminEmail, getTeamName } from "@/lib/email/send";
import { abstractTemplate } from "@/lib/email/templates";
import { webhookAbstract, sendTeamsNotification } from "@/lib/webhook";
import { logFormError } from "@/lib/form-log";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const required = ["name", "email", "phone", "country"];
    const missing = required.filter((f) => !formData.get(f)?.toString().trim());
    if (missing.length > 0) {
      return NextResponse.json({ success: false, message: `Missing fields: ${missing.join(", ")}` }, { status: 400 });
    }

    // Extract text fields as plain object
    const fields: Record<string, string> = {};
    for (const [key, value] of formData.entries()) {
      if (value instanceof File) continue;
      fields[key] = value.toString();
    }

    // Handle file: convert to base64
    const file = formData.get("pdf_file") as File | null;
    if (file && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      fields.pdf_file = buffer.toString("base64");
      fields.pdf_filename = file.name;
      fields.pdf_mimetype = file.type;
    }

    const logBase = { form_type: "abstract", pc_id: fields.pc_id, conference_id: fields.conference_id, email: fields.email };

    // Submit to CMS first (response drives frontend — must be fast)
    const finalResult = await upsertFormSubmission("/form-submissions/abstract", fields);

    // Run email, Teams, webhook in background after response is sent
    after(async () => {
      await Promise.allSettled([
        (async () => {
          try {
            const teamName = await getTeamName();
            const template = abstractTemplate({
              name: fields.name || "",
              title: fields.title || "",
              email: fields.email || "",
              alt_email: fields.alt_email || "",
              organization: fields.organization || "",
              phone: fields.phone || "",
              whatsapp: fields.whatsapp || "",
              city: fields.city || "",
              country: fields.country || "",
              interested_in: fields.interested_in || fields.intrested || "",
              abstract_title: fields.abstract_title || fields.session || "",
              message: fields.message || "",
            }, teamName);
            await sendAdminEmail(template);
          } catch (err) {
            console.error("Email failed for abstract:", err);
            logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "EMAIL_FAILED", request_payload: fields, notes: "Email notification failed for abstract" });
          }
        })(),
        sendTeamsNotification("Abstract Submission", fields, fields.pdf_download_url).catch((err) => {
          console.error("Teams failed for abstract:", err);
          logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "TEAMS_FAILED", request_payload: fields, notes: "Teams notification failed for abstract" });
        }),
        webhookAbstract(fields).catch((err) => {
          console.error("CMS webhook failed for abstract:", err);
          logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "CMS_WEBHOOK_FAILED", request_payload: fields, notes: "CMS webhook failed for abstract" });
        }),
      ]);
    });

    return NextResponse.json({ success: true, data: finalResult });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Submission failed";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
