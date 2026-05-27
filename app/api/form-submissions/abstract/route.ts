import { NextRequest, NextResponse, after } from "next/server";
import { cmsPostFormData } from "@/lib/cms";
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

    // Extract text fields as plain object (for email/teams/webhook side-effects)
    const fields: Record<string, string> = {};
    for (const [key, value] of formData.entries()) {
      if (value instanceof File) continue;
      fields[key] = value.toString();
    }

    // Forward incoming multipart as-is to CMS (preserves the File binary).
    const cmsForm = new FormData();
    const file = (formData.get("file") || formData.get("pdf_file")) as File | null;
    if (file instanceof File && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const blob = new Blob([buffer], { type: file.type || "application/octet-stream" });
      cmsForm.append("file", blob, file.name);
    }

    // Accept both new and legacy field names from the client.
    const abstractTitle = fields.abstract_title || fields.session || "";
    const interestedIn = fields.interested_in || fields.intrested || "";

    const textFields: Record<string, string> = {
      name: fields.name || "",
      email: fields.email || "",
      pc_id: fields.pc_id || "",
      conference_id: fields.conference_id || "",
      abstract_title: abstractTitle,
      interested_in: interestedIn,
      country: fields.country || "",
      organization: fields.organization || "",
      title: fields.title || "",
      alt_email: fields.alt_email || "",
      phone: fields.phone || "",
      whatsapp: fields.whatsapp || "",
      city: fields.city || "",
      message: fields.message || "",
    };
    for (const [k, v] of Object.entries(textFields)) {
      if (v) cmsForm.append(k, v);
    }
    cmsForm.append("form_type", "abstract");

    console.log("[abstract] forwarding keys:", [...cmsForm.keys()], "file?", !!file);

    const logBase = { form_type: "abstract", pc_id: fields.pc_id, conference_id: fields.conference_id, email: fields.email };

    // Submit to CMS first (response drives frontend — must be fast)
    const finalResult = await cmsPostFormData<Record<string, unknown>>(
      "/form-submissions/abstract",
      cmsForm,
    );

    // CMS returns the uploaded file's S3 URL — forward that to the webhook.
    const resultData = (finalResult?.data ?? finalResult) as Record<string, unknown>;
    const s3Url =
      (resultData?.pdf_file as string) ||
      (resultData?.file_url as string) ||
      (resultData?.pdf_download_url as string) ||
      (resultData?.attachment_url as string) ||
      "";
    console.log("[abstract] CMS response keys:", Object.keys(resultData || {}), "s3Url:", s3Url);
    if (s3Url) fields.pdf_download_url = s3Url;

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
              interested_in: fields.interested_in || "",
              abstract_title: fields.abstract_title || "",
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
