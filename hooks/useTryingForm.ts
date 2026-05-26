"use client";

import { useRef, useCallback } from "react";
import { withBase } from "@/lib/basePath";

interface UseTryingFormOptions {
  formType: string;
  pcId: number;
  conferenceId: number;
}

export function useTryingForm({ formType, pcId, conferenceId }: UseTryingFormOptions) {
  const sessionIdRef = useRef<string | null>(null);
  const trackedRef = useRef<{ name: string; email: string }>({ name: "", email: "" });
  const pendingRef = useRef<Promise<void> | null>(null);

  const sendTrying = useCallback(async () => {
    const { name, email } = trackedRef.current;
    if (!name && !email) return;

    try {
      const res = await fetch(withBase("/api/trying-local"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(sessionIdRef.current ? { id: sessionIdRef.current } : {}),
          name,
          email,
          pc_id: pcId,
          conference_id: conferenceId,
          form_type: formType,
        }),
      });
      const data = await res.json();
      if (data.success && data.id) {
        sessionIdRef.current = data.id;
      }
    } catch {
      // Silent fail
    }
  }, [formType, pcId, conferenceId]);

  const trackField = useCallback(
    (field: "name" | "email", value: string) => {
      const trimmed = value.trim();
      if (trackedRef.current[field] === trimmed) return;
      trackedRef.current[field] = trimmed;
      if (!trimmed && !trackedRef.current[field === "name" ? "email" : "name"]) return;

      const doSend = async () => {
        if (pendingRef.current) await pendingRef.current;
        pendingRef.current = sendTrying();
        await pendingRef.current;
        pendingRef.current = null;
      };
      doSend();
    },
    [sendTrying],
  );

  const cleanup = useCallback(() => {
    const docId = sessionIdRef.current;
    if (!docId) return;
    fetch(withBase(`/api/trying-local?id=${docId}`), { method: "DELETE" }).catch(() => {});
    sessionIdRef.current = null;
    trackedRef.current = { name: "", email: "" };
  }, []);

  return { trackField, cleanup };
}
