"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";
import ImageCaptcha, { type ImageCaptchaHandle } from "@/components/ImageCaptcha";
import { useTryingForm } from "@/hooks/useTryingForm";
import countries from "@/data/countries.json";
import { withBase } from "@/lib/basePath";

interface AbstractFormClientProps {
  pcId: number;
  conferenceId: number;
}

export default function AbstractFormClient({ pcId, conferenceId }: AbstractFormClientProps) {
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const captchaRef = useRef<ImageCaptchaHandle>(null);
  const { trackField, cleanup } = useTryingForm({ formType: "abstract", pcId, conferenceId });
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
    formData.append("pc_id", String(pcId));
    formData.append("conference_id", String(conferenceId));

    try {
      const res = await fetch(withBase("/api/form-submissions/abstract"), {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (res.ok && data.success) {
        cleanup();
        setStatus({ type: "success", message: "Your abstract has been submitted successfully. We will review and get back to you shortly." });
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
      <form className="widget-subscribe-form" encType="multipart/form-data" onSubmit={handleSubmit} autoComplete="off">
        <div className="row">
          <div className="col-md-6 col-sm-6 col-xs-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-title">Title<span className="star">*</span>:</label>
              <select name="title" id="ab-title" required defaultValue="">
                <option value="">Select</option>
                <option value="Dr.">Dr.</option>
                <option value="Mr.">Mr.</option>
                <option value="Miss.">Miss.</option>
                <option value="Mrs.">Mrs.</option>
              </select>
            </div>
          </div>
          <div className="col-md-6 col-sm-6 col-xs-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-name">Name<span className="star">*</span>:</label>
              <input type="text" className="form-control" name="name" placeholder="Enter name" id="ab-name" required onBlur={(e) => trackField("name", e.target.value)} />
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-6 col-sm-6 col-xs-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-email">Email<span className="star">*</span>:</label>
              <input type="email" className="form-control" name="email" placeholder="Enter Email" id="ab-email" required onBlur={(e) => trackField("email", e.target.value)} />
            </div>
          </div>
          <div className="col-md-6 col-sm-6 col-xs-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-alt-email">Alternative Email</label>
              <input type="email" className="form-control" name="alt_email" placeholder="Enter Alternative Email" id="ab-alt-email" />
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-6 col-sm-6 col-xs-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-phone">Phone<span className="star">*</span>:</label>
              <input type="text" className="form-control" name="phone" placeholder="Enter Phone" id="ab-phone" required />
            </div>
          </div>
          <div className="col-md-6 col-sm-6 col-xs-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-whatsapp">WhatsApp Number:</label>
              <input type="text" className="form-control" name="whatsapp" placeholder="Enter WhatsApp Number" id="ab-whatsapp" />
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-6 col-sm-6 col-xs-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-city">City<span className="star">*</span>:</label>
              <input type="text" className="form-control" name="city" placeholder="Enter City" id="ab-city" required />
            </div>
          </div>
          <div className="col-md-6 col-sm-6 col-xs-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-organization">Organization<span className="star">*</span>:</label>
              <input type="text" className="form-control" name="organization" placeholder="Enter Organization" id="ab-organization" required />
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-6 col-sm-6 col-xs-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-country">Select Country/Region<span className="star">*</span>:</label>
              <select name="country" id="ab-country" required defaultValue="">
                <option value="">Select</option>
                {countries.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="col-md-6 col-sm-6 col-xs-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-intrested">Interested In<span className="star">*</span>:</label>
              <select name="interested_in" id="ab-intrested" required defaultValue="">
                <option value="">Select One</option>
                <option value="Oral Presentation (In-Person)">Oral Presentation (In-Person)</option>
                <option value="Oral Presentation (Virtual)">Oral Presentation (Virtual)</option>
                <option value="Poster Presentation (In-Person)">Poster Presentation (In-Person)</option>
                <option value="Poster Presentation (Virtual)">Poster Presentation (Virtual)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-session">Abstract Title<span className="star">*</span>:</label>
              <input type="text" className="form-control" name="abstract_title" placeholder="Abstract Title" id="ab-session" required />
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-message">Your Message:</label>
              <textarea rows={5} className="text-aria" name="message" id="ab-message" placeholder="Message"></textarea>
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-md-12">
            <div className="form-group">
              <label className="upper" htmlFor="ab-pdf">Upload Your Abstract File<span className="star">*</span>:</label>
              <input
                type="file"
                name="file"
                id="ab-pdf"
                className="form-control attachment bb"
                accept=".pdf,.doc,.docx,.rtf,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/rtf"
                required
              />
              <span className="small">Select PDF, DOC, DOCX or RTF File</span>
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
              <button type="submit" className="btn btn-reveal btn-dark-theme submit" disabled={submitting}>
                <span className="btntext">{submitting ? "SUBMITTING..." : " Submit Abstract "}</span>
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
