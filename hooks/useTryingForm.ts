"use client";

// Draft capture for partially-filled forms. Mount it in a form component, feed
// it field values as they change, and call `clearDraft()` once the real
// submission succeeds.
//
// The backend dedupes on pc_id + conference_id + email + form_type (live rows
// only), so most duplicate-record risk is handled server-side. What this hook
// owns is everything the server cannot see:
//
//   Debounce       One capture ~900ms after typing stops, not one per keystroke.
//   Email gate     The API requires a valid email and keys the draft on it, so
//                  nothing is sent until the user has typed one.
//   Email change   If the user corrects their address mid-draft, the row keyed
//                  to the OLD address is retired — otherwise it is orphaned,
//                  since the server can never match it again.
//   Page refresh   Server-side dedupe already collapses these; the stored id
//                  simply lets clearDraft() retire the exact row.
//   Multiple tabs  Same — both tabs key on the same email and converge on one
//                  record. Last write wins, correct for a draft.
//   Network drop   Captures are fire-and-forget; failures are swallowed and the
//                  values stay marked dirty for the next attempt. Typing is
//                  never blocked, and no error ever reaches the user.
//   Ordering       Single-flight guard: one capture in the air at a time, and
//                  the newest values are always what gets sent, so a slow
//                  request can never overwrite a newer one.

import { useCallback, useEffect, useRef } from "react";
import { withBase } from "@/lib/basePath";

const DEBOUNCE_MS = 900;
const TTL_MS = 24 * 60 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface TryingDraftRef {
  id: string;
  email: string;
}

interface StoredRef extends TryingDraftRef {
  saved_at: number;
}

interface UseTryingFormOptions {
  /** Must be one of the types /api/trying-forms allows. */
  formType: string;
  /** Set false to disable capture entirely. */
  enabled?: boolean;
}

function storageKey(formType: string): string {
  return `trying-form:${formType}`;
}

function readRef(formType: string): TryingDraftRef | null {
  try {
    const raw = window.localStorage.getItem(storageKey(formType));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredRef;
    if (!parsed?.id) return null;
    if (!parsed.saved_at || Date.now() - parsed.saved_at > TTL_MS) {
      window.localStorage.removeItem(storageKey(formType));
      return null;
    }
    return { id: parsed.id, email: parsed.email ?? "" };
  } catch {
    // Private mode / quota / corrupt value. Capture still works; it just
    // cannot resume across reloads.
    return null;
  }
}

function writeRef(formType: string, ref: TryingDraftRef): void {
  try {
    const stored: StoredRef = { ...ref, saved_at: Date.now() };
    window.localStorage.setItem(storageKey(formType), JSON.stringify(stored));
  } catch {
    /* ignore */
  }
}

function dropRef(formType: string): void {
  try {
    window.localStorage.removeItem(storageKey(formType));
  } catch {
    /* ignore */
  }
}

/** Fire-and-forget retire of a draft; used for cleanup and email changes. */
function retire(params: Record<string, string>): void {
  const qs = new URLSearchParams(params);
  // keepalive so it still goes out if the page is navigating away.
  fetch(withBase(`/api/trying-forms?${qs.toString()}`), { method: "DELETE", keepalive: true }).catch(() => {});
}

export function useTryingForm({ formType, enabled = true }: UseTryingFormOptions) {
  const valuesRef = useRef<Record<string, string>>({});
  const refRef = useRef<TryingDraftRef | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inFlightRef = useRef(false);
  const dirtyRef = useRef(false);
  const lastSentRef = useRef("");
  const clearedRef = useRef(false);

  // Resume whatever draft this browser already has for this form.
  useEffect(() => {
    refRef.current = readRef(formType);
  }, [formType]);

  const send = useCallback(async () => {
    if (!enabled || clearedRef.current) return;
    if (inFlightRef.current) return; // single-flight; trailing edit re-arms below

    const values = valuesRef.current;
    const email = (values.email ?? "").toLowerCase();
    if (!EMAIL_RE.test(email)) return; // nothing to key a draft on yet

    const fingerprint = JSON.stringify(values);
    if (fingerprint === lastSentRef.current) {
      dirtyRef.current = false;
      return;
    }

    // The user corrected their address: the row keyed to the old one can never
    // be matched again, so retire it rather than leave it orphaned.
    const prev = refRef.current;
    if (prev?.email && prev.email !== email) {
      retire({ id: prev.id });
      refRef.current = null;
      dropRef(formType);
    }

    inFlightRef.current = true;
    dirtyRef.current = false;
    try {
      const res = await fetch(withBase("/api/trying-forms"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, email, form_type: formType }),
        keepalive: true,
      });
      const data = (await res.json().catch(() => null)) as
        | { success?: boolean; id?: string }
        | null;

      if (data?.success && data.id) {
        refRef.current = { id: data.id, email };
        writeRef(formType, refRef.current);
        lastSentRef.current = fingerprint;
      }
      // On failure we deliberately do NOT update lastSentRef, so the same
      // values go out again on the next change.
    } catch {
      dirtyRef.current = true; // offline / aborted — retry on next edit
    } finally {
      inFlightRef.current = false;
      if (dirtyRef.current && !clearedRef.current) {
        dirtyRef.current = false;
        void send();
      }
    }
  }, [enabled, formType]);

  /** Feed the hook a field value. Safe to call on every keystroke. */
  const track = useCallback(
    (field: string, value: string) => {
      if (!enabled || clearedRef.current) return;
      const trimmed = (value ?? "").trim();
      if (valuesRef.current[field] === trimmed) return;
      if (trimmed) valuesRef.current[field] = trimmed;
      else delete valuesRef.current[field];

      dirtyRef.current = true;
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => void send(), DEBOUNCE_MS);
    },
    [enabled, send],
  );

  /** Track several fields at once, e.g. from a controlled-form state object. */
  const trackAll = useCallback(
    (fields: Record<string, string | undefined | null>) => {
      for (const [k, v] of Object.entries(fields)) track(k, v ?? "");
    },
    [track],
  );

  /** Send now rather than waiting out the debounce. Use on field blur. */
  const flush = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    void send();
  }, [send]);

  /**
   * Call after a SUCCESSFUL submit. Stops further capture, forgets the ref and
   * retires the draft. The submit routes also retire it server-side by email —
   * this is the fast path, that is the reliable one.
   */
  const clearDraft = useCallback(() => {
    clearedRef.current = true;
    if (timerRef.current) clearTimeout(timerRef.current);
    const ref = refRef.current;
    const email = (valuesRef.current.email ?? "").toLowerCase();
    refRef.current = null;
    valuesRef.current = {};
    lastSentRef.current = "";
    dropRef(formType);

    if (ref?.id) retire({ id: ref.id });
    else if (EMAIL_RE.test(email)) retire({ email, form_type: formType });
  }, [formType]);

  // Last-chance flush when the tab is hidden or closed mid-edit. `pagehide`
  // fires where `beforeunload` does not (bfcache, mobile Safari), and the
  // keepalive on the fetch lets the request outlive the document.
  useEffect(() => {
    if (!enabled) return;
    const onLeave = () => {
      if (!dirtyRef.current || clearedRef.current) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      void send();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") onLeave();
    };
    window.addEventListener("pagehide", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [enabled, send]);

  return { track, trackAll, flush, clearDraft };
}
