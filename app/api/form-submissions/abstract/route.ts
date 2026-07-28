// Abstract submissions — multipart. Never-fail cascade apicdbms → CMS → local
// dead-letter. Two field-name rules are load-bearing on the apicdbms tier: the
// file must upload as `abstract_file`, and `abstract_title` / `interested_in`
// are the required names. apicdbms does not return the stored file's URL from
// /submit, so after() recovers it from the list endpoint before the fan-out
// reads it. See docs/FORMS-INTEGRATION-SISTER-SITES.md in nursing-next-ranjith.

import { NextRequest, NextResponse, after } from "next/server";
import { cmsPostFormData, getFormIds } from "@/lib/cms";
import { submitFormDataToFormsApi, getFormsApiRecordById } from "@/lib/forms-api";
import { saveFailedSubmission } from "@/lib/failed-submission-store";
import { deleteTryingForm } from "@/lib/trying-forms";
import { sendAdminEmail, getTeamName } from "@/lib/email/send";
import { abstractTemplate } from "@/lib/email/templates";
import { webhookAbstract, sendTeamsNotification, sendGlobalTeamsNotification } from "@/lib/webhook";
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

    // ── apicdbms multipart payload ──
    // The file MUST go up under the field name `abstract_file`: under any
    // other name the backend silently drops it and the S3 URL is lost.
    const apiForm = new FormData();
    for (const [k, v] of Object.entries(textFields)) {
      if (v) apiForm.append(k, v);
    }
    let fileBuffer: Buffer | null = null;
    if (file instanceof File && file.size > 0) {
      fileBuffer = Buffer.from(await file.arrayBuffer());
      apiForm.append(
        "abstract_file",
        new Blob([new Uint8Array(fileBuffer)], { type: file.type || "application/octet-stream" }),
        file.name,
      );
    }

    // ── Never-fail cascade: apicdbms → CMS (multipart) → local dead-letter ──
    let finalResult: Record<string, unknown> | undefined;
    let savedVia: "apicdbms" | "cms" | "local";
    try {
      finalResult = await submitFormDataToFormsApi<Record<string, unknown>>("abstract", apiForm);
      savedVia = "apicdbms";
    } catch (apiErr) {
      await logFormError({
        ...logBase, action: "failed", error_message: String(apiErr),
        error_code: "FORMS_API_FAILED", request_payload: fields,
        notes: "apicdbms failed; falling back to CMS",
      }).catch(() => {});
      try {
        finalResult = await cmsPostFormData<Record<string, unknown>>(
          "/form-submissions/abstract",
          cmsForm,
        );
        savedVia = "cms";
      } catch (cmsErr) {
        await logFormError({
          ...logBase, action: "failed", error_message: String(cmsErr),
          error_code: "CMS_FALLBACK_FAILED", request_payload: fields,
          notes: "CMS fallback failed; storing in dead-letter",
        }).catch(() => {});
        // Carry the file as base64 so the submission is recoverable in full.
        const deadFields: Record<string, unknown> = { ...fields, ...textFields };
        if (file && fileBuffer) {
          deadFields.pdf_file = fileBuffer.toString("base64");
          deadFields.pdf_filename = file.name;
          deadFields.pdf_mimetype = file.type;
        }
        await saveFailedSubmission({
          form_type: "abstract", api_form_type: "abstract", fields: deadFields,
          api_error: String(apiErr), cms_error: String(cmsErr),
        });
        savedVia = "local";
        finalResult = { stored: "local" };
      }
    }

    // Recover the stored file's URL. apicdbms puts it on `abstract_file` but
    // omits it from /submit; the CMS returns it directly under other keys.
    const resultData = (finalResult?.data ?? finalResult) as Record<string, unknown>;
    const s3Url =
      (resultData?.abstract_file as string) ||
      (resultData?.pdf_file as string) ||
      (resultData?.file_url as string) ||
      (resultData?.pdf_download_url as string) ||
      (resultData?.attachment_url as string) ||
      "";
    if (s3Url && /^https?:\/\//.test(s3Url)) fields.pdf_download_url = s3Url;
    // Normalise the mapped names onto the fan-out snapshot.
    if (abstractTitle) fields.abstract_title = abstractTitle;
    if (interestedIn) fields.interested_in = interestedIn;

    // Run email, Teams, webhook in background after response is sent
    after(async () => {
      // Recover the S3 URL apicdbms omits from /submit. MUST be awaited before
      // the fan-out tasks are constructed below — they read
      // fields.pdf_download_url by value, so a late write would never reach
      // the email, the Teams card or the CRM webhook.
      if (!fields.pdf_download_url && file && savedVia === "apicdbms") {
        const recId = (resultData as { id?: string | number })?.id;
        if (recId != null) {
          const rec = await getFormsApiRecordById<{ abstract_file?: string }>(recId).catch(() => null);
          if (rec?.abstract_file && /^https?:\/\//.test(rec.abstract_file)) {
            fields.pdf_download_url = rec.abstract_file;
          }
        }
      }
      const fileUrl = fields.pdf_download_url || "";

      const tasks: Promise<unknown>[] = [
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
              abstract_file: fileUrl,
            }, teamName);
            await sendAdminEmail(template);
          } catch (err) {
            console.error("Email failed for abstract:", err);
            logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "EMAIL_FAILED", request_payload: fields, notes: "Email notification failed for abstract" });
          }
        })(),
        sendTeamsNotification("Abstract Submission", fields, fileUrl || undefined).catch((err) => {
          console.error("Teams failed for abstract:", err);
          logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "TEAMS_FAILED", request_payload: fields, notes: "Teams notification failed for abstract" });
        }),
        webhookAbstract(fields).catch((err) => {
          console.error("CMS webhook failed for abstract:", err);
          logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "CMS_WEBHOOK_FAILED", request_payload: fields, notes: "CMS webhook failed for abstract" });
        }),
      ];

      // Abstract is submitted for real now — retire its draft. The ids come
      // from getFormIds(), matching the key /api/trying-forms captured under;
      // the client payload can carry a stale prerendered value that never
      // matches. See the note in ../route.ts.
      tasks.push(
        (async () => {
          const { pcId, conferenceId } = await getFormIds();
          return deleteTryingForm({
            pc_id: pcId,
            conference_id: conferenceId,
            email: String(fields.email ?? "").trim().toLowerCase(),
            form_type: "abstract",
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
            `⚠️ Fallback save → ${destination} — Abstract Submission`,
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
