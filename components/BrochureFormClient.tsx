"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";
import ImageCaptcha, { type ImageCaptchaHandle } from "@/components/ImageCaptcha";
import { useTryingForm } from "@/hooks/useTryingForm";
import countries from "@/data/countries.json";
import { withBase } from "@/lib/basePath";

interface BrochureFormClientProps {
  pcId: number;
  conferenceId: number;
  /**
   * URL to the conference brochure PDF (from CMS `latest.brochure_file`).
   * When present, a Download / View Brochure pair is rendered on successful
   * submit so users get the file directly instead of waiting for an email.
   */
  brochureFile?: string | null;
}

export default function BrochureFormClient({ pcId, conferenceId, brochureFile }: BrochureFormClientProps) {
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const captchaRef = useRef<ImageCaptchaHandle>(null);
  const { trackField, cleanup } = useTryingForm({ formType: "brochure", pcId, conferenceId });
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
      form_type: "brochure",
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
        setStatus({
          type: "success",
          message: brochureFile
            ? "Thank you for your interest. Your download has started — use the links below if it didn't."
            : "Thank you! The brochure has been sent to your email.",
        });
        form.reset();
        captchaRef.current?.refresh();

        // Auto-trigger the download in a new tab. The synthetic anchor click
        // is the safest cross-browser way to do this after an async fetch —
        // window.open() is often popup-blocked when fired after a network
        // round-trip (user-gesture token expired). The visible Download /
        // View links in the success banner still work as a fallback.
        if (brochureFile && typeof window !== "undefined") {
          try {
            const a = document.createElement("a");
            a.href = brochureFile;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            a.download = "";
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
          } catch {
            // Browser blocked the auto-download — the banner links remain available.
          }
        }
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
      <form className="widget-subscribe-form" onSubmit={handleSubmit} autoComplete="off">
        <div className="row">
          <div className="col-md-6">
            <div className="form-group">
              <label className="upper" htmlFor="br-name">Name<span className="star">*</span>:</label>
              <input type="text" className="form-control" name="name" placeholder="Enter Name" id="br-name" required onBlur={(e) => trackField("name", e.target.value)} />
            </div>
          </div>
          <div className="col-md-6">
            <div className="form-group">
              <label className="upper" htmlFor="br-email">Email<span className="star">*</span>:</label>
              <input type="email" className="form-control" name="email" placeholder="Enter Email" id="br-email" required onBlur={(e) => trackField("email", e.target.value)} />
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-md-6">
            <div className="form-group">
              <label className="upper" htmlFor="br-phone">Phone<span className="star">*</span>:</label>
              <input type="text" className="form-control" name="phone" placeholder="Enter Phone" id="br-phone" required />
            </div>
          </div>
          <div className="col-md-6">
            <div className="form-group">
              <label className="upper" htmlFor="br-country">Select Country/Region<span className="star">*</span>:</label>
              <select name="country" id="br-country" required defaultValue="">
                <option value="">Select</option>
                {countries.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-md-12">
            <div className="form-group">
              <label className="upper" htmlFor="br-message">Your Message:</label>
              <textarea rows={5} className="form-control" name="message" id="br-message" placeholder="Message"></textarea>
            </div>
          </div>
          <div className="col-md-12">
            <div className="form-group">
              <ImageCaptcha ref={captchaRef} />
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-md-12 m-t-20">
            <div className="form-group">
              <button type="submit" className="btn btn-dark-theme submit" disabled={submitting}>
                <span className="btntext">{submitting ? "SENDING..." : " Download Brochure "}</span>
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
            <span style={{ flex: 1 }}>
              <strong>{status.type === "success" ? "Success: " : "Error: "}</strong>{status.message}
              {status.type === "success" && brochureFile && (
                <>
                  {" "}
                  <a
                    href={brochureFile}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#2d6a3f", fontWeight: 600, textDecoration: "underline", marginRight: 12 }}
                  >
                    Download Brochure
                  </a>
                  <a
                    href={brochureFile}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#2d6a3f", fontWeight: 600, textDecoration: "underline" }}
                  >
                    View Brochure
                  </a>
                </>
              )}
            </span>
            <button onClick={() => setStatus(null)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, lineHeight: 1, color: "inherit", padding: "0 4px" }} aria-label="Dismiss">&times;</button>
          </div>
        )}
      </form>
    </>
  );
}
