"use client";

import { useState, useRef, useMemo, useCallback, useEffect, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import ImageCaptcha, { type ImageCaptchaHandle } from "@/components/ImageCaptcha";
import CountrySelect from "@/components/CountrySelect";
import { useTryingForm } from "@/hooks/useTryingForm";
import { withBase } from "@/lib/basePath";

const REG_COOKIE = "reg_form_data";
const PAYMENT_COOKIE = "reg_payment_data";

function setCookie(name: string, data: Record<string, unknown>) {
  document.cookie = `${name}=${encodeURIComponent(btoa(JSON.stringify(data)))};path=/;SameSite=Lax`;
}

function getCookie(name: string): Record<string, unknown> | null {
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  if (!match) return null;
  try {
    return JSON.parse(atob(decodeURIComponent(match.split("=").slice(1).join("="))));
  } catch { return null; }
}

interface PricingDeadline {
  title: string;
  shortDesc: string;
  deadlineDate: string;
}

interface PricingType {
  id: string;
  label: string;
  prices: string[];
}

interface AccommodationOption {
  value: string;
  label: string;
  price: number;
}

interface DateOption {
  value: string;
  label: string;
}

interface DiscountEntry {
  id: number;
  email: string;
  percRegister: number;
  percAccom: number;
  customAmount: number;
}

interface RegisterFormClientProps {
  pcId: number;
  conferenceId: number;
  conferenceShortName: string;
  pricingTable: {
    deadlines: PricingDeadline[];
    types: PricingType[];
  };
  accommodation: AccommodationOption[];
  checkinDates: readonly DateOption[];
  checkoutDates: readonly DateOption[];
  accompanyingPrice: number;
  pageDescription?: string;
  discounts?: DiscountEntry[];
}

function parsePrice(priceStr: string): number {
  return parseInt(priceStr.replace(/[^0-9]/g, ""), 10) || 0;
}

function calcNights(checkin: string, checkout: string): number {
  if (!checkin || !checkout) return 0;
  const [dIn, mIn, yIn] = checkin.split("-").map(Number);
  const [dOut, mOut, yOut] = checkout.split("-").map(Number);
  const dateIn = new Date(yIn, mIn - 1, dIn);
  const dateOut = new Date(yOut, mOut - 1, dOut);
  const diff = Math.round((dateOut.getTime() - dateIn.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export default function RegisterFormClient({
  pcId,
  conferenceId,
  conferenceShortName,
  pricingTable,
  accommodation,
  checkinDates,
  checkoutDates,
  accompanyingPrice,
  pageDescription,
  discounts = [],
}: RegisterFormClientProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const captchaRef = useRef<ImageCaptchaHandle>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const { trackField, cleanup } = useTryingForm({ formType: "register", pcId, conferenceId });
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!status) return;
    statusRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const timer = setTimeout(() => setStatus(null), 10000);
    return () => clearTimeout(timer);
  }, [status]);

  const [selectedType, setSelectedType] = useState(pricingTable.types[0]?.id ?? "");
  const [selectedAccom, setSelectedAccom] = useState<string | null>(null);
  const [checkin, setCheckin] = useState("");
  const [checkout, setCheckout] = useState("");
  const [participants, setParticipants] = useState(1);
  const [accompanying, setAccompanying] = useState(0);

  const [formTitle, setFormTitle] = useState("");
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formAltEmail, setFormAltEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formWhatsapp, setFormWhatsapp] = useState("");
  const [formInstitution, setFormInstitution] = useState("");
  const [formCountry, setFormCountry] = useState("");

  // Restore from cookie on mount
  useEffect(() => {
    const saved = getCookie(REG_COOKIE);
    if (!saved) return;
    if (saved.title) setFormTitle(String(saved.title));
    if (saved.name) setFormName(String(saved.name));
    if (saved.email) setFormEmail(String(saved.email));
    if (saved.alt_email) setFormAltEmail(String(saved.alt_email));
    if (saved.phone) setFormPhone(String(saved.phone));
    if (saved.whatsapp) setFormWhatsapp(String(saved.whatsapp));
    if (saved.institution) setFormInstitution(String(saved.institution));
    if (saved.country) setFormCountry(String(saved.country));
    if (saved.selectedType) setSelectedType(String(saved.selectedType));
    if (saved.selectedAccom) setSelectedAccom(String(saved.selectedAccom));
    if (saved.checkin) setCheckin(String(saved.checkin));
    if (saved.checkout) setCheckout(String(saved.checkout));
    if (saved.participants) setParticipants(Number(saved.participants));
    if (saved.accompanying) setAccompanying(Number(saved.accompanying));
  }, []);

  const selectedPricing = useMemo(
    () => pricingTable.types.find((t) => t.id === selectedType),
    [pricingTable.types, selectedType],
  );

  // Default to the last deadline so SSR and the first client render agree.
  // The real deadline-based index is computed in useEffect once we're on the
  // client; the brief flash of "last column" pricing is the trade-off for
  // avoiding a hydration mismatch when server-vs-browser "today" diverges.
  const [activeDeadlineIndex, setActiveDeadlineIndex] = useState(
    () => Math.max(0, pricingTable.deadlines.length - 1),
  );

  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const idx = pricingTable.deadlines.findIndex((d) => {
      const dt = new Date(d.deadlineDate + "T00:00:00");
      return dt >= today;
    });
    setActiveDeadlineIndex(idx >= 0 ? idx : Math.max(0, pricingTable.deadlines.length - 1));
  }, [pricingTable.deadlines]);

  const baseRegPrice = selectedPricing ? parsePrice(selectedPricing.prices[activeDeadlineIndex]) : 0;
  const nights = calcNights(checkin, checkout);
  const accomOption = accommodation.find((a) => a.value === selectedAccom);
  const accomBase = accomOption && nights > 0 ? accomOption.price * nights : 0;

  const matchedDiscount = useMemo(() => {
    const e = formEmail.trim().toLowerCase();
    if (!e) return null;
    return discounts.find((d) => d.email === e) ?? null;
  }, [discounts, formEmail]);

  const regPrice = matchedDiscount && matchedDiscount.customAmount > 0
    ? matchedDiscount.customAmount
    : baseRegPrice;

  const totalRegBeforeDiscount = regPrice * participants;
  const regDiscountAmount = matchedDiscount && matchedDiscount.customAmount === 0 && matchedDiscount.percRegister > 0
    ? Math.round(totalRegBeforeDiscount * matchedDiscount.percRegister) / 100
    : 0;
  const totalRegPrice = totalRegBeforeDiscount - regDiscountAmount;

  const accomDiscountAmount = matchedDiscount && matchedDiscount.percAccom > 0
    ? Math.round(accomBase * matchedDiscount.percAccom) / 100
    : 0;
  const totalAccomPrice = accomBase - accomDiscountAmount;
  const accomPrice = accomBase;

  const totalAccompanying = accompanying * accompanyingPrice;
  const totalPrice = totalRegPrice + totalAccomPrice + totalAccompanying;

  const categoryLabel = selectedPricing
    ? selectedPricing.label.toLowerCase().replace("(", "").replace(")", "")
    : "";

  const handleAccomChange = useCallback((value: string) => {
    setSelectedAccom((prev) => (prev === value ? null : value));
    setCheckin("");
    setCheckout("");
  }, []);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!captchaRef.current?.validate()) return;

    if (selectedAccom) {
      if (!checkin || !checkout) {
        setStatus({ type: "error", message: "Please select both check-in and check-out dates when accommodation is selected." });
        return;
      }
    }

    setSubmitting(true);
    setStatus(null);

    const form = e.currentTarget;
    const formData = new FormData(form);

    setCookie(REG_COOKIE, {
      title: formTitle, name: formName, email: formEmail, alt_email: formAltEmail,
      phone: formPhone, whatsapp: formWhatsapp, institution: formInstitution, country: formCountry,
      selectedType, selectedAccom, checkin, checkout, participants, accompanying,
    });

    const regId = `${conferenceShortName}-${new Date().getFullYear()}-reg${Date.now()}`;

    const payload = {
      register_id: regId,
      title: formData.get("title"),
      name: formData.get("name"),
      email: formData.get("email"),
      alt_email: formData.get("alt_email"),
      phone: formData.get("phone"),
      whatsapp: formData.get("whatsapp"),
      institution: formData.get("institution"),
      country: formData.get("country"),
      participation_type: selectedPricing?.label || selectedType,
      accommodation: selectedAccom || "",
      checkin_date: checkin,
      checkout_date: checkout,
      nights,
      participants,
      accompanying,
      registration_fee_per_participant: regPrice,
      total_price: totalPrice,
      pc_id: pcId,
      conference_id: conferenceId,
      ...(matchedDiscount && {
        discount_id: matchedDiscount.id,
        discount_email: matchedDiscount.email,
        discount_perc_register: matchedDiscount.percRegister,
        discount_perc_accom: matchedDiscount.percAccom,
        discount_custom_amount: matchedDiscount.customAmount,
        discount_register_amount: regDiscountAmount,
        discount_accom_amount: accomDiscountAmount,
      }),
    };

    try {
      const res = await fetch(withBase("/api/form-submissions/register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok && data.success) {
        cleanup();
        if (data.data?.payment_url) {
          window.location.href = data.data.payment_url;
          return;
        }
        const responseId = data.data?.id || data.data?._id || data.data?.data?.id || regId;
        setCookie(PAYMENT_COOKIE, {
          id: responseId,
          name: `${String(formData.get("title") || "")} ${String(formData.get("name") || "")}`.trim(),
          email: String(formData.get("email") || ""),
          phone: String(formData.get("phone") || ""),
          country: String(formData.get("country") || ""),
          type: selectedPricing?.label || "",
          price: regPrice,
          participants,
          totalReg: totalRegPrice,
          accompanying,
          accompanyingTotal: totalAccompanying,
          accomLabel: accomOption?.label || "",
          accomPrice: totalAccomPrice,
          total: totalPrice,
          pc_id: pcId,
          conference_id: conferenceId,
        });
        router.push("/register/payment");
        return;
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
    <form ref={formRef} className="widget-subscribe-form" method="post" action="/register" onSubmit={handleSubmit} autoComplete="off">

      <div className="p-0">
        <div className="row center">
          <div className="col-md-12 p-b-20">
            <div className="row col-md-12 p-t-20"></div>

            <div className="row m-t-0">
              <div className="col-md-8 hidden-xs"> </div>
              <div className="col-md-4 pull-right secure-max-width hidden-xs p-r-0">
                <div className="secureimageBox">
                  <img src={withBase("/images/siteseal_ssl.gif")} className="img-responsive p-t-10" alt="SSL Secure" />
                </div>
                <div className="secureimageBox">
                  <img src={withBase("/images/payment-icons.png")} className="img-responsive" alt="Payment Icons" />
                </div>
              </div>
            </div>

            <div className="row">
              <div className="register-form">
                <div className="row">
                  <div className="col-md-6 col-sm-6 col-xs-12">
                    <div className="form-group">
                      <label className="upper" htmlFor="reg-title"> Title<span className="star">*</span>: </label>
                      <select name="title" id="reg-title" required value={formTitle} onChange={(e) => setFormTitle(e.target.value)}>
                        <option value="">Select</option>
                        <option value="Dr.">Dr.</option>
                        <option value="Prof.">Prof.</option>
                        <option value="Mr.">Mr.</option>
                        <option value="Miss.">Miss.</option>
                        <option value="Mrs.">Mrs.</option>
                      </select>
                    </div>
                  </div>
                  <div className="col-md-6 col-sm-6 col-xs-12">
                    <div className="form-group">
                      <label className="upper" htmlFor="reg-name"> Name<span className="star">*</span>: </label>
                      <input type="text" className="form-control required" name="name" placeholder="Enter name" id="reg-name" required value={formName} onChange={(e) => setFormName(e.target.value)} onBlur={(e) => trackField("name", e.target.value)} />
                    </div>
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6 col-sm-6 col-xs-12">
                    <div className="form-group">
                      <label className="upper" htmlFor="reg-email"> Email<span className="star">*</span>: </label>
                      <input type="email" className="form-control required" name="email" placeholder="Enter Email" id="reg-email" required value={formEmail} onChange={(e) => setFormEmail(e.target.value)} onBlur={(e) => trackField("email", e.target.value)} />
                      {matchedDiscount && (
                        <small style={{ color: "#2d6a3f", fontWeight: 600, display: "block", marginTop: 4 }}>
                          {matchedDiscount.customAmount > 0
                            ? `Special rate applied: $${matchedDiscount.customAmount} per participant`
                            : `Discount applied${matchedDiscount.percRegister > 0 ? ` — ${matchedDiscount.percRegister}% off registration` : ""}${matchedDiscount.percAccom > 0 ? `, ${matchedDiscount.percAccom}% off accommodation` : ""}`}
                        </small>
                      )}
                    </div>
                  </div>
                  <div className="col-md-6 col-sm-6 col-xs-12">
                    <div className="form-group">
                      <label className="upper" htmlFor="reg-alt-email"> Alternative Email </label>
                      <input type="email" className="form-control" name="alt_email" placeholder="Enter Alternative Email" id="reg-alt-email" value={formAltEmail} onChange={(e) => setFormAltEmail(e.target.value)} />
                    </div>
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6 col-sm-6 col-xs-12">
                    <div className="form-group">
                      <label className="upper" htmlFor="reg-phone"> Phone<span className="star">*</span>: </label>
                      <input type="tel" className="form-control required" name="phone" placeholder="Enter Phone" id="reg-phone" required value={formPhone} onChange={(e) => setFormPhone(e.target.value)} />
                    </div>
                  </div>
                  <div className="col-md-6 col-sm-6 col-xs-12">
                    <div className="form-group">
                      <label className="upper" htmlFor="reg-whatsapp"> WhatsApp Number: </label>
                      <input type="tel" className="form-control" name="whatsapp" placeholder="Enter WhatsApp Number" id="reg-whatsapp" value={formWhatsapp} onChange={(e) => setFormWhatsapp(e.target.value)} />
                    </div>
                  </div>
                </div>

                <div className="row">
                  <div className="col-md-6 col-sm-6 col-xs-12">
                    <div className="form-group">
                      <label className="upper" htmlFor="reg-institution"> Institution:<span className="star">*</span>: </label>
                      <input type="text" className="form-control required" name="institution" placeholder="Enter Institution" id="reg-institution" required value={formInstitution} onChange={(e) => setFormInstitution(e.target.value)} />
                    </div>
                  </div>
                  <div className="col-md-6 col-sm-6 col-xs-12">
                    <div className="form-group">
                      <label className="upper" htmlFor="reg-country"> Select Country/Region<span className="star">*</span>: </label>
                      <CountrySelect id="reg-country" required className="form-control" value={formCountry} onChange={setFormCountry} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pricing note */}
      <div className="p-t-0 p-b-0">
        <div className="row">
          <div className="col-md-9"></div>
          <div className="col-md-3">
            <span style={{ float: 'right', fontSize: '14px', color: '#4c4a4a' }}> *All prices are in USD only </span>
          </div>
        </div>
      </div>

      {/* Dynamic Registration Pricing Table */}
      <div className="p-0 m-b-0">
        <div className="col-md-12 p-0">
          <div className="new_registration RegTabs">
            <div className="row m-l-0 m-r-0 m-t-0 m-b-10 titel-heading">
              <div className="col-md-3 col-sm-5 col-xs-3 types-cat">
                <h4 style={{ textTransform: "uppercase" }}>Types of Participation</h4>
              </div>
              {pricingTable.deadlines.map((d, i) => (
                <div className="col-md-3 col-sm-2 col-xs-3 p-l-0" key={i}>
                  <h4>{d.title} <span>{d.shortDesc}</span></h4>
                </div>
              ))}
            </div>

            <div className="body-sec">
              {pricingTable.types.map((type) => {
                const isSelected = selectedType === type.id;
                return (
                  <div className="row m-0 price-bar" key={type.id}>
                    <div className="col-md-3 col-sm-5 col-xs-3 p-l-0">
                      <div className="p-for">
                        <label className="text" style={{ cursor: "pointer" }}>
                          <input
                            type="radio"
                            name="reg_price"
                            value={type.id}
                            checked={isSelected}
                            onChange={() => setSelectedType(type.id)}
                            style={{ marginRight: 8 }}
                          />
                          {type.label}
                        </label>
                      </div>
                    </div>
                    {type.prices.map((price, j) => (
                      <div
                        className={`col-md-3 col-sm-2 col-xs-3 text-center p-l-0 td-bg${j === activeDeadlineIndex && isSelected ? " success-active" : ""}`}
                        key={j}
                      >
                        <span className={j === activeDeadlineIndex && isSelected ? "success1" : ""}>{price}</span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Spacer between pricing table and accommodation */}
      <div style={{ display: 'block', height: 2, background: '#FFF', width: '100%', clear: 'both' }} />

      {/* Accommodation */}
      {accommodation.length > 0 && (
        <div className="accom-sec">
          <div className="heading m-b-10">
            <h4 style={{ textAlign: "center", padding: "10px 0", fontWeight: 600 }}>Accommodation (Per Night)</h4>
          </div>
          <div className="accom-desk">
            <div className="row justify-content-between row-flex" style={{ padding: "0 10px" }}>
              {accommodation.map((opt) => (
                <div className="col-md-4 col-sm-4 col-xs-12" key={opt.value}>
                  <div className="accom-box">
                    <span>
                      <label style={{ cursor: "pointer", marginBottom: 0 }}>
                        <input
                          type="checkbox"
                          checked={selectedAccom === opt.value}
                          onChange={() => handleAccomChange(opt.value)}
                          style={{ marginRight: 6 }}
                        />
                        {opt.label}
                      </label>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Check-in / Check-out */}
      {selectedAccom && (
        <div className="row m-b-10">
          <div className="col-md-4">
            <div className="form-group">
              <label className="upper" htmlFor="checkin-date">Check In</label>
              <select id="checkin-date" className="form-control" name="checkin_date" value={checkin} onChange={(e) => { setCheckin(e.target.value); setCheckout(""); }}>
                <option value="">Select Check In</option>
                {checkinDates.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="col-md-4">
            <div className="form-group">
              <label className="upper" htmlFor="checkout-date">Check Out</label>
              <select id="checkout-date" className="form-control" name="checkout_date" value={checkout} onChange={(e) => setCheckout(e.target.value)}>
                <option value="">Select Check Out</option>
                {checkoutDates.map((d) => {
                  let disabled = true;
                  if (checkin) {
                    const [dIn, mIn, yIn] = checkin.split("-").map(Number);
                    const [dOut, mOut, yOut] = d.value.split("-").map(Number);
                    disabled = new Date(yOut, mOut - 1, dOut).getTime() - new Date(yIn, mIn - 1, dIn).getTime() < 2 * 86400000;
                  }
                  return <option key={d.value} value={d.value} disabled={disabled}>{d.label}</option>;
                })}
              </select>
            </div>
          </div>
          <div className="col-md-4">
            <div className="form-group">
              <label className="upper" htmlFor="num-nights">Nights</label>
              <input id="num-nights" type="text" className="form-control" value={nights || ""} readOnly />
            </div>
          </div>
        </div>
      )}

      {/* Participants & Accompanying */}
      <div className="row m-t-10">
        <div className="col-md-6">
          <div className="form-group">
            <label htmlFor="num-participants">No. of Participants ( ${regPrice} each under <strong>{categoryLabel}</strong> category ):</label>
            <select id="num-participants" className="form-control" name="participants" value={participants} onChange={(e) => setParticipants(Number(e.target.value))}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="col-md-6">
          <div className="form-group">
            <label htmlFor="accompanying-persons">No of Accompanying Persons ( ${accompanyingPrice} each )</label>
            <select id="accompanying-persons" className="form-control" name="accompanying" value={accompanying} onChange={(e) => setAccompanying(Number(e.target.value))}>
              {Array.from({ length: 11 }, (_, i) => i).map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Registration Summary */}
      <div className="m-t-20 m-b-20">
        <div style={{ border: "1px solid #ddd", borderRadius: 4, padding: 15 }}>
          <h4 style={{ marginBottom: 10 }}>Registration Summary</h4>
          <table className="table" style={{ marginBottom: 0 }}>
            <tbody>
              <tr><td><strong>Registration Price:</strong></td><td className="text-right">${regPrice}</td></tr>
              <tr><td><strong>Participants:</strong></td><td className="text-right">{participants}</td></tr>
              {regDiscountAmount > 0 && (
                <tr style={{ color: "#2d6a3f" }}>
                  <td><strong>Registration Discount ({matchedDiscount?.percRegister}%):</strong></td>
                  <td className="text-right">-${regDiscountAmount.toFixed(2)}</td>
                </tr>
              )}
              <tr style={{ backgroundColor: "#ddd" }}><td><strong>Total Registration Price:</strong></td><td className="text-right">${totalRegPrice.toFixed(2)}</td></tr>
              {accompanying > 0 && (
                <tr><td><strong>Accompanying Persons ({accompanying} x ${accompanyingPrice}):</strong></td><td className="text-right">${totalAccompanying}</td></tr>
              )}
              {accomPrice > 0 && (
                <tr><td><strong>Accommodation ({nights} night{nights > 1 ? "s" : ""} x ${accomOption!.price}):</strong></td><td className="text-right">${accomBase.toFixed(2)}</td></tr>
              )}
              {accomDiscountAmount > 0 && (
                <tr style={{ color: "#2d6a3f" }}>
                  <td><strong>Accommodation Discount ({matchedDiscount?.percAccom}%):</strong></td>
                  <td className="text-right">-${accomDiscountAmount.toFixed(2)}</td>
                </tr>
              )}
              <tr><td><strong>Total Price:</strong></td><td className="text-right"><span className="lead" style={{ fontWeight: 700 }}>${totalPrice % 1 === 0 ? totalPrice.toFixed(0) : totalPrice.toFixed(2)}</span></td></tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Captcha */}
      <div className="row m-t-20 m-b-10">
        <div className="col-md-12 text-center">
          <div className="form-group" style={{ display: "inline-block" }}>
            <ImageCaptcha ref={captchaRef} />
          </div>
        </div>
      </div>

      {/* Policy Agreement */}
      <div className="row m-b-20">
        <div className="col-md-12 text-center">
          <p style={{ fontSize: 13 }}>
            By clicking &quot;Proceed to Pay&quot;, you agree to the privacy policy, terms &amp; conditions and cancellation policy.
          </p>
        </div>
      </div>

      {/* Buttons */}
      <div className="row m-t-0 m-b-20">
        <div className="col-md-12 text-center">
          <button type="reset" className="btn" style={{ marginRight: 10, padding: "12px 22px", fontSize: 15, backgroundColor: "#222", borderColor: "#222", color: "#fff", borderRadius: 0 }}>Reset</button>
          <button type="submit" className="btn btn-dark-theme" disabled={submitting} style={{ padding: "12px 28px", fontSize: 16 }}>
            {submitting ? "Processing..." : "Proceed To Register"}
          </button>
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

      {pageDescription && (
        <div className="row m-t-20">
          <div className="col-md-12">
            <div
              style={{ border: "1px solid #ddd", borderRadius: 4, padding: 20 }}
              suppressHydrationWarning
              dangerouslySetInnerHTML={{ __html: pageDescription }}
            />
          </div>
        </div>
      )}
    </form>
  );
}
