import { cmsPost } from "@/lib/cms";

interface FormLogPayload {
  form_type: string;
  pc_id?: number | string;
  conference_id?: number | string;
  email?: string;
  action: "failed";
  submission_id?: string;
  error_message: string;
  error_code: string;
  request_payload?: Record<string, unknown>;
  notes: string;
}

/**
 * Log a form submission failure to the CMS /forms-log endpoint.
 * Fire-and-forget — never throws.
 */
export async function logFormError(payload: FormLogPayload): Promise<void> {
  try {
    await cmsPost("/forms-log", payload);
  } catch (err) {
    console.error("[forms-log] Failed to log error:", err);
  }
}
