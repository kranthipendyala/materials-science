"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";
import ImageCaptcha, { type ImageCaptchaHandle } from "@/components/ImageCaptcha";
import CountrySelect from "@/components/CountrySelect";
import { useTryingForm } from "@/hooks/useTryingForm";
import { withBase } from "@/lib/basePath";

interface ContactFormClientProps {
  pcId: number;
  conferenceId: number;
}

export default function ContactFormClient({ pcId, conferenceId }: ContactFormClientProps) {
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const captchaRef = useRef<ImageCaptchaHandle>(null);
  const { trackField, cleanup } = useTryingForm({ formType: "contact", pcId, conferenceId });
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
      form_type: "contact",
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      country: formData.get("country"),
      message: formData.get("message"),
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
        cleanup();
        setStatus({ type: "success", message: "Thank you for contacting us. We will write back to you within 24-48 hours." });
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
    <>
      <form className="widget-contact-form" onSubmit={handleSubmit} autoComplete="off">
        <div className="row">
          <div className="col-md-6">
            <div className="form-group">
              <label className="upper" htmlFor="c-name">Name<span className="star">*</span>:</label>
              <input type="text" className="form-control" name="name" placeholder="Enter Name" id="c-name" required onBlur={(e) => trackField("name", e.target.value)} />
            </div>
          </div>
          <div className="col-md-6">
            <div className="form-group">
              <label className="upper" htmlFor="c-email">Email<span className="star">*</span>:</label>
              <input type="email" className="form-control" name="email" placeholder="Enter Email" id="c-email" required onBlur={(e) => trackField("email", e.target.value)} />
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-md-6">
            <div className="form-group">
              <label className="upper" htmlFor="c-phone">Phone<span className="star">*</span>:</label>
              <input type="text" className="form-control" name="phone" placeholder="Enter Phone" id="c-phone" required />
            </div>
          </div>
          <div className="col-md-6">
            <div className="form-group">
              <label className="upper" htmlFor="c-country">Select Country/Region<span className="star">*</span>:</label>
              <CountrySelect id="c-country" required className="form-control" />
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-md-12">
            <div className="form-group">
              <label className="upper" htmlFor="c-message">Your Message<span className="star">*</span>:</label>
              <textarea rows={5} className="form-control" name="message" id="c-message" placeholder="Message" required></textarea>
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-12">
            <div className="form-group">
              <ImageCaptcha ref={captchaRef} />
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-12 m-t-20">
            <div className="form-group">
              <button type="submit" className="btn btn-dark-theme btn-full submit" disabled={submitting}>
                <span className="btntext">{submitting ? "SENDING..." : " Send Message "}</span>
                {!submitting && <i className="fa fa-arrow-right"></i>}
              </button>
            </div>
          </div>
        </div>

        {status && (
          <div ref={statusRef} style={{ background: status.type === "success" ? "#f0faf2" : "#fef2f2", border: `1px solid ${status.type === "success" ? "#b8e6c4" : "#fca5a5"}`, borderRadius: 8, padding: "14px 18px", marginTop: 20, color: status.type === "success" ? "#2d6a3f" : "#991b1b", fontSize: 15, lineHeight: 1.5, display: "flex", alignItems: "center", gap: 12 }}>
            {status.type === "success" ? (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2d6a3f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><polyline points="20 6 9 17 4 12" /></svg>
            ) : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#991b1b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
            )}
            <span style={{ flex: 1 }}><strong>{status.type === "success" ? "Success: " : "Error: "}</strong>{status.message}</span>
            <button onClick={() => setStatus(null)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, lineHeight: 1, color: "inherit", padding: "0 4px" }} aria-label="Dismiss">&times;</button>
          </div>
        )}
      </form>
    </>
  );
}
