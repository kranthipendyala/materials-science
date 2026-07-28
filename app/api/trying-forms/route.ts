// /api/trying-forms — draft capture for partially-filled forms.
//
// The browser calls this as the user types (debounced by hooks/useTryingForm).
// It proxies to the apicdbms Trying Form API so abandoned forms are still
// recoverable as leads, and resolves the conference identity server-side via
// getFormIds() rather than trusting whatever the client posts.
//
// POST   { form_type, email, ...fields }  → { success, id, attempt }
//   Creates the draft, or updates the existing one. Dedup is SERVER-SIDE on
//   pc_id + conference_id + email + form_type, so page refreshes and multiple
//   tabs collapse onto one record without the client tracking an id.
//   `email` is mandatory — it is the dedupe key, and the API rejects captures
//   without it. Nothing is sent until the user has typed a plausible address.
//
// DELETE ?id=… | ?email=…&form_type=…    → { success }
//   Client-side cleanup after a successful submit. The authoritative removal
//   happens server-side in the submit routes, which retire the draft once the
//   submission lands — that still runs if the browser is closed first.
//
// Replaces the older trying-local buffer + 30-minute cron, which had no way to
// retire a draft once its form was actually submitted.
//
// This endpoint is deliberately forgiving: a draft capture must never surface
// an error to someone mid-typing. Failures answer success:false with a 200 so
// the client simply carries on.

import { NextRequest, NextResponse } from "next/server";
import { getFormIds } from "@/lib/cms";
import { captureTryingForm, deleteTryingForm } from "@/lib/trying-forms";

export const dynamic = "force-dynamic";

/** Mirrors TryingFormService::$validTypes in the apicdbms backend. */
const ALLOWED_TYPES = new Set([
  "contact",
  "register",
  "abstract",
  "brochure",
  "subscribers",
  "signup",
  "getintouch",
  "newsletter_signup",
]);

/**
 * This site's own form_type vocabulary differs from the API enum in two
 * places. Map before validating so callers can keep using the local names.
 */
const TYPE_ALIASES: Record<string, string> = {
  subscriber: "subscribers",
  signup_for_updates: "newsletter_signup",
  enquiry: "contact",
  sponsor: "contact",
};

/**
 * Exactly the columns `trying_form_submissions` has (minus the ones we set
 * ourselves). Anything else is dropped here rather than silently discarded by
 * the backend — a draft is a lead, not a full submission, and money/free-text
 * fields have no business half-written into the trying index.
 */
const CAPTURE_FIELDS = new Set([
  "title",
  "name",
  "alt_email",
  "phone",
  "whatsapp",
  "country",
  "city",
  "organization",
  "institution",
  "message",
]);

const MAX_FIELD_LEN = 300;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function resolveType(raw: string): string {
  const t = String(raw ?? "").trim();
  return TYPE_ALIASES[t] || t;
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, message: "invalid JSON body" }, { status: 400 });
  }

  const formType = resolveType(String(body.form_type ?? ""));
  if (!ALLOWED_TYPES.has(formType)) {
    return NextResponse.json(
      { success: false, message: `unsupported form type "${formType}"` },
      { status: 400 },
    );
  }

  // The API requires a valid email and dedupes on it. Until the user has typed
  // one there is nothing to key a draft on, so hold off rather than create
  // rows that can never be matched, updated or retired.
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ success: false, message: "awaiting a valid email" });
  }

  const fields: Record<string, string> = {};
  for (const [key, value] of Object.entries(body)) {
    if (!CAPTURE_FIELDS.has(key)) continue;
    if (typeof value !== "string") continue;
    const trimmed = value.trim().slice(0, MAX_FIELD_LEN);
    if (trimmed) fields[key] = trimmed;
  }

  const { pcId, conferenceId } = await getFormIds();

  const ref = await captureTryingForm({
    ...fields,
    email,
    form_type: formType,
    pc_id: pcId,
    conference_id: conferenceId,
  });

  if (!ref) {
    // Capture did not land (API down / credentials wrong). Reported without an
    // error status so the client keeps working.
    return NextResponse.json({ success: false, id: null });
  }

  return NextResponse.json({ success: true, id: ref.id, attempt: ref.attempt });
}

export async function DELETE(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const id = q.get("id") ?? "";
  const email = (q.get("email") ?? "").trim().toLowerCase();
  const formType = resolveType(q.get("form_type") ?? "");

  if (id) {
    return NextResponse.json({ success: await deleteTryingForm({ id }) });
  }
  if (EMAIL_RE.test(email) && ALLOWED_TYPES.has(formType)) {
    const { pcId, conferenceId } = await getFormIds();
    return NextResponse.json({
      success: await deleteTryingForm({
        pc_id: pcId,
        conference_id: conferenceId,
        email,
        form_type: formType,
      }),
    });
  }
  return NextResponse.json(
    { success: false, message: "Provide id, or email + form_type" },
    { status: 400 },
  );
}
