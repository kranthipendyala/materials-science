import { cmsGet, cmsPost, cmsPut } from "@/lib/cms";

interface ExistingRecord {
  id?: string;
  _id?: string;
  attempt_count?: number;
  attempt?: number;
  [key: string]: unknown;
}

/** Extract the first record from various CMS response shapes */
function extractFirst(data: unknown): ExistingRecord | null {
  if (!data) return null;

  // Direct array: [{...}, ...]
  if (Array.isArray(data) && data.length > 0) return data[0];

  // Object with nested structure
  if (typeof data === "object" && data !== null) {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.docs) && obj.docs.length > 0) return obj.docs[0] as ExistingRecord;
    if (Array.isArray(obj.data) && obj.data.length > 0) return obj.data[0] as ExistingRecord;
    // Single record object with an id
    if (obj.id || obj._id) return obj as ExistingRecord;
  }

  return null;
}

/**
 * Upsert a form submission: if a record with the same email + pc_id + conference_id + form_type
 * already exists, update it and increment attempt_count. Otherwise, create a new one.
 * All field values are sent as original (no encoding).
 */
export async function upsertFormSubmission<T>(
  endpoint: string,
  fields: Record<string, unknown>,
): Promise<T> {
  const email = fields.email ? String(fields.email) : "";
  const pcId = fields.pc_id ? String(fields.pc_id) : "";
  const conferenceId = fields.conference_id ? String(fields.conference_id) : "";
  const formType = endpoint.split("/").filter(Boolean).pop() || "";

  // Try to find existing record matching email + pc_id + conference_id + form_type
  if (email && pcId && conferenceId) {
    try {
      const query = new URLSearchParams({
        email,
        pc_id: pcId,
        conference_id: conferenceId,
        form_type: formType,
      });
      const response = await cmsGet<unknown>(`${endpoint}?${query.toString()}`);
      const existing = extractFirst(response);

      if (existing) {
        const docId = existing.id || existing._id;
        const currentAttempt = Math.max(Number(existing.attempt) || 0, Number(existing.attempt_count) || 0);
        const nextAttempt = currentAttempt + 1;
        const basePath = endpoint.replace(/\/[^/]+$/, "");

        return cmsPut<T>(`${basePath}/doc/${docId}`, {
          ...fields,
          form_type: formType,
          attempt_count: nextAttempt,
          attempt: nextAttempt,
        });
      }
    } catch (err) {
      console.error("[dedup] Lookup failed, creating new record:", err);
    }
  }

  // No existing record found — create new
  const payload = {
    ...fields,
    form_type: formType,
    attempt_count: 1,
    attempt: 1,
  };
  console.log("[dedup] Creating new record, payload:", JSON.stringify(payload, null, 2));
  return cmsPost<T>(endpoint, payload);
}
