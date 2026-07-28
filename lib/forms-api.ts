// apicdbms unified Form API (Slim 4) — the PRIMARY destination for every form
// submission. The CMS write (lib/form-dedup) is now the fallback tier and the
// dead-letter store (lib/failed-submission-store) the last resort, so a
// submission is never lost even when both upstreams are down.
//
// Ported from nursing-next-ranjith per docs/FORMS-INTEGRATION-SISTER-SITES.md.
// Verified behaviour:
//
//   POST /submit          create a submission (urlencoded OR multipart for files)
//   POST /payment-status  update payment state by id or web_token
//   GET  ?limit=N         list, newest-first — id/email/web_token filters are
//                         IGNORED, so callers must scan and match client-side
//
// Auth is the Staticauth token ONLY. Do not send a ci_session cookie: it is a
// rotating ~2h session and a stale one makes the server reject the request
// (401/403) even when the token is valid.

const FORMS_API_BASE_URL =
  process.env.FORMS_API_BASE_URL || "https://apicdbms.magnusgroup.online/api/forms";
const FORMS_API_STATICAUTH = process.env.FORMS_API_STATICAUTH || "";
// Shared secret matched by a Cloudflare WAF "Skip" rule so server-side requests
// from Vercel bypass the Managed/JS Challenge a headless fetch cannot solve.
const FORMS_API_BYPASS_SECRET = process.env.FORMS_API_BYPASS_SECRET || "";

/**
 * Map an internal form_type to the apicdbms enum: contact | register |
 * abstract | brochure | subscribers | signup | getintouch | newsletter_signup.
 *
 * This site's own vocabulary differs from the API's in two places —
 * `subscriber` and `signup_for_updates` — hence the remaps below.
 */
const FORM_TYPE_MAP: Record<string, string> = {
  contact: "contact",
  enquiry: "contact",
  getintouch: "getintouch",
  brochure: "brochure",
  sponsor: "contact",
  subscriber: "subscribers",
  signup_for_updates: "newsletter_signup",
};

export function formsApiType(formType: string): string {
  return FORM_TYPE_MAP[formType] || formType;
}

function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  if (FORMS_API_STATICAUTH) headers.Staticauth = FORMS_API_STATICAUTH;
  if (FORMS_API_BYPASS_SECRET) headers["X-Bypass-Secret"] = FORMS_API_BYPASS_SECRET;
  return headers;
}

function parseBody(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

/**
 * Log origin diagnostics so a WAF/IP block (Cloudflare 403 vs app 401) is
 * identifiable from server logs when local works but prod does not, then throw.
 */
function throwApiError(label: string, url: string, res: Response, text: string, data: unknown): never {
  console.error(`[forms-api] ${label}`, {
    url,
    status: res.status,
    server: res.headers.get("server"),
    cfRay: res.headers.get("cf-ray"),
    cfMitigated: res.headers.get("cf-mitigated"),
    // false here means the deployment is missing FORMS_API_BYPASS_SECRET;
    // true + still challenged means the Cloudflare rule is not matching.
    bypassSecretSent: Boolean(FORMS_API_BYPASS_SECRET),
    bodySnippet: text.slice(0, 300),
  });
  throw new Error((data as { message?: string })?.message || `Forms API error: ${res.status} for ${url}`);
}

/** Submit as application/x-www-form-urlencoded. Throws on non-2xx. */
export async function submitToFormsApi<T>(
  formType: string,
  fields: Record<string, unknown>,
): Promise<T> {
  const url = `${FORMS_API_BASE_URL}/submit`;

  const body = new URLSearchParams();
  body.append("form_type", formsApiType(formType));
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    body.append(key, String(value));
  }

  const res = await fetch(url, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/x-www-form-urlencoded" }),
    body: body.toString(),
    cache: "no-store",
  });

  const text = await res.text();
  const data = parseBody(text);
  if (!res.ok) throwApiError("Non-OK response", url, res, text, data);
  return data as T;
}

/**
 * Submit as multipart/form-data — for forms carrying a file (abstract PDF).
 * The file MUST be appended under the field name `abstract_file`; any other
 * name is silently dropped by the backend and the S3 URL is lost. Do NOT set
 * Content-Type — fetch must set the multipart boundary itself.
 */
export async function submitFormDataToFormsApi<T>(
  formType: string,
  formData: FormData,
): Promise<T> {
  const url = `${FORMS_API_BASE_URL}/submit`;

  formData.set("form_type", formsApiType(formType));

  const res = await fetch(url, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
    cache: "no-store",
  });

  const text = await res.text();
  const data = parseBody(text);
  if (!res.ok) throwApiError("Non-OK response (multipart)", url, res, text, data);
  return data as T;
}

/**
 * Update payment status (POST /payment-status) by id or web_token. Use this
 * rather than re-POSTing to /submit: a resubmit carrying an existing web_token
 * returns "Duplicate submission" WITHOUT updating the record.
 */
export async function updateFormsApiPaymentStatus<T>(
  fields: Record<string, unknown>,
): Promise<T> {
  const url = `${FORMS_API_BASE_URL}/payment-status`;

  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    body.append(key, String(value));
  }

  const res = await fetch(url, {
    method: "POST",
    headers: authHeaders({ "Content-Type": "application/x-www-form-urlencoded" }),
    body: body.toString(),
    cache: "no-store",
  });

  const text = await res.text();
  const data = parseBody(text);
  if (!res.ok) throwApiError("payment-status non-OK response", url, res, text, data);
  return data as T;
}

/**
 * Fetch a stored submission by id. The list is newest-first and per-record GET
 * and query filters are unsupported, so scan the most recent `searchLimit`
 * rows. Used to recover `abstract_file` (the S3 URL /submit omits).
 */
export async function getFormsApiRecordById<T>(
  id: number | string,
  searchLimit = 100,
): Promise<T | null> {
  const url = `${FORMS_API_BASE_URL}?limit=${searchLimit}`;

  const res = await fetch(url, { headers: authHeaders(), cache: "no-store" });
  if (!res.ok) return null;

  const body = await res.json().catch(() => null);
  const rows: Array<{ id?: unknown }> = body?.data ?? [];
  const target = String(id);
  return (rows.find((r) => String(r.id) === target) ?? null) as T | null;
}
