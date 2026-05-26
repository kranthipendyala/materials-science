"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";
import ImageCaptcha, { type ImageCaptchaHandle } from "@/components/ImageCaptcha";
import { withBase } from "@/lib/basePath";

interface SignUpFormProps {
  pcId: number;
  conferenceId: number;
}

export default function SignUpForm({ pcId, conferenceId }: SignUpFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const captchaRef = useRef<ImageCaptchaHandle>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!status) return;
    statusRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const timer = setTimeout(() => setStatus(null), 10000);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!captchaRef.current?.validate()) return;

    setSubmitting(true);
    setStatus(null);

    const form = e.currentTarget;
    const formData = new FormData(form);

    const payload = {
      form_type: "signup_for_updates",
      first_name: formData.get("first_name"),
      last_name: formData.get("last_name"),
      email: formData.get("email"),
      pc_id: pcId,
      conference_id: conferenceId,
    };

    try {
      const res = await fetch(withBase("/api/form-submissions"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        setStatus({ type: "success", message: "Thank you! You have been signed up for updates." });
        form.reset();
        captchaRef.current?.refresh();
      } else {
        setStatus({ type: "error", message: data.message || "Something went wrong. Please try again." });
        captchaRef.current?.refresh();
      }
    } catch {
      setStatus({ type: "error", message: "Network error. Please try again later." });
      captchaRef.current?.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="widget-subscribe-form" onSubmit={handleSubmit} autoComplete="off">
      <div className="row">
        <div className="form-group col-sm-12 m-b-0">
          <label htmlFor="signup-email">Email</label>
          <input type="email" className="form-control email" name="email" placeholder="Email" id="signup-email" required />
        </div>
        <div className="form-group col-sm-12 m-b-0">
          <label htmlFor="signup-first-name">First Name</label>
          <input type="text" className="form-control name" name="first_name" placeholder="First Name" id="signup-first-name" required />
        </div>
        <div className="form-group col-sm-12 m-b-0">
          <label htmlFor="signup-last-name">Last Name</label>
          <input type="text" className="form-control name" name="last_name" placeholder="Last Name" id="signup-last-name" required />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-12 m-t-10 m-b-10">
          <ImageCaptcha ref={captchaRef} />
        </div>
      </div>
      <p className="ct-text">
        By submitting this form, you are consenting to receive emails and notifications
        from Magnus Group. You can revoke your consent to receive emails at any time by
        using the Safe Unsubscribe link, found at the bottom of every email.
      </p>
      <div className="row">
        <div className="m-t-0 m-l-10 m-r-10 center">
          <button type="submit" className="btn-1 btn-lg btn-rounded btn-reveal btn-full submit" disabled={submitting}>
            <span className="btn-signtxt">{submitting ? "SENDING..." : "SEND MESSAGE"}</span>
            {!submitting && <i className="fa fa-arrow-right"></i>}
          </button>
        </div>
      </div>

      {status && (
        <div ref={statusRef} style={{ background: status.type === "success" ? "#f0faf2" : "#fef2f2", border: `1px solid ${status.type === "success" ? "#b8e6c4" : "#fca5a5"}`, borderRadius: 8, padding: "14px 18px", marginTop: 10, color: status.type === "success" ? "#2d6a3f" : "#991b1b", fontSize: 14, lineHeight: 1.5, display: "flex", alignItems: "center", gap: 10 }}>
          {status.type === "success" ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2d6a3f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><polyline points="20 6 9 17 4 12" /></svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#991b1b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
          )}
          <span style={{ flex: 1 }}><strong>{status.type === "success" ? "Success: " : "Error: "}</strong>{status.message}</span>
          <button onClick={() => setStatus(null)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, lineHeight: 1, color: "inherit", padding: "0 4px" }} aria-label="Dismiss">&times;</button>
        </div>
      )}
    </form>
  );
}
