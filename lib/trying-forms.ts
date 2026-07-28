// Trying Form API (apicdbms) — captures partial, unsubmitted form entries so
// abandoned forms are still recoverable as leads.
//
// Lifecycle:
//   1. User types an email       → POST /trying-forms/submit   (creates a row)
//   2. User keeps editing        → POST /trying-forms/submit   (updates it, attempt++)
//   3. User abandons             → row stays in the trying records
//   4. User submits for real     → POST /trying-forms/delete   (row retired)
//
// Contract verified against the backend source at
// C:\xampp\htdocs\magnus\apicdbms (routes/trying-forms.php,
// src/Controllers/TryingFormController.php, src/Support/TryingFormService.php):
//
//   Auth      Staticauth header on the whole group (same token as /api/forms)
//   Required  pc_id (int), conference_id (int), email (valid address)
//   Columns   title name email alt_email phone whatsapp country city
//             organization institution message notes status attempt
//             — anything else is silently dropped by the service
//   Aliases   type→form_type, company→organization, sign_email→email,
//             first_name+last_name→name
//   Dedup     SERVER-SIDE on pc_id + conference_id + email + form_type, live
//             rows only. A repeat updates that row and bumps `attempt` — so
//             page refreshes and multiple tabs collapse onto one record
//             without the client tracking anything.
//   Response  { status, updated, message, id, attempt }  201 create / 200 update
//             NOTE: no web_token, unlike /api/forms/submit.
//
// Every function is best-effort and MUST NOT throw into the request path that
// serves a user typing in a form. Callers get null/false instead.



const TRYING_API_BASE_URL =
  process.env.TRYING_API_BASE_URL || "https://apicdbms.magnusgroup.online/api/trying-forms";
const FORMS_API_STATICAUTH = process.env.FORMS_API_STATICAUTH || "";
const FORMS_API_BYPASS_SECRET = process.env.FORMS_API_BYPASS_SECRET || "";

export interface TryingDraftRef {
  id: string;
  attempt: number;
}

/** The key the API dedupes and resolves drafts on, when the id isn"t known. */
export interface TryingDraftKey {
  pc_id: number;
  conference_id: number;
  email: string;
  form_type: string;
}

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
  };
  if (FORMS_API_STATICAUTH) headers.Staticauth = FORMS_API_STATICAUTH;
  if (FORMS_API_BYPASS_SECRET) headers["X-Bypass-Secret"] = FORMS_API_BYPASS_SECRET;
  return headers;
}

function encodeBody(fields: Record<string, unknown>): string {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null || value === "") continue;
    body.append(key, String(value));
  }
  return body.toString();
}

/**
 * Create or update the caller"s draft. The server dedupes on
 * pc_id + conference_id + email + form_type, so this is safe to call
 * repeatedly — no client-side id is needed to avoid duplicates.
 *
 * Returns the draft ref, or null if the capture did not land. Never throws.
 */
export async function captureTryingForm(
  fields: Record<string, unknown>,
): Promise<TryingDraftRef | null> {
  const url = `${TRYING_API_BASE_URL}/submit`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: authHeaders(),
      body: encodeBody(fields),
      cache: "no-store",
      // A draft capture must never hold a connection open. If the API is slow
      // we drop this capture; the next keystroke tries again.
      signal: AbortSignal.timeout(8000),
    });

    const text = await res.text();
    let data: { status?: boolean; id?: string | number; attempt?: number } | null = null;
    try {
      data = JSON.parse(text);
    } catch {
      /* non-JSON body falls through to the !ok branch or the null return */
    }

    if (!res.ok || !data?.status) {
      // eslint-disable-next-line no-console
      console.warn("[trying-forms] capture rejected", {
        url,
        status: res.status,
        bodySnippet: text.slice(0, 200),
      });
      return null;
    }

    if (data.id === undefined || data.id === null || data.id === "") return null;
    return { id: String(data.id), attempt: Number(data.attempt ?? 1) };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("[trying-forms] capture failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

/**
 * Retire a draft once its form has been submitted for real, so the trying
 * records only ever hold abandoned/in-progress entries.
 *
 * Address it by `id` when known, otherwise by the dedupe key — the browser
 * that started the draft is often not the one that finishes it, and the
 * submitting server always knows who submitted.
 *
 * The API is idempotent here (an unknown or already-retired draft answers 200
 * with deleted:false), so this is safe to call unconditionally after a
 * submission. Returns true only when a row was actually retired. Never throws:
 * a failed cleanup leaves a stale draft, which beats failing a submission the
 * user just completed.
 */
export async function deleteTryingForm(
  target: { id?: string | number } | TryingDraftKey,
): Promise<boolean> {
  const hasId = "id" in target && target.id !== undefined && target.id !== null && target.id !== "";
  const hasKey = "email" in target && Boolean(target.email);
  if (!hasId && !hasKey) return false;

  const url = `${TRYING_API_BASE_URL}/delete`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: authHeaders(),
      body: encodeBody(target as Record<string, unknown>),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const text = await res.text();
    if (!res.ok) {
      // eslint-disable-next-line no-console
      console.warn("[trying-forms] delete rejected", {
        url,
        status: res.status,
        bodySnippet: text.slice(0, 200),
      });
      return false;
    }
    let data: { status?: boolean; deleted?: boolean } | null = null;
    try {
      data = JSON.parse(text);
    } catch {
      return false;
    }
    return Boolean(data?.deleted);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("[trying-forms] delete failed:", err instanceof Error ? err.message : err);
    return false;
  }
}
