"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { withBase } from "@/lib/basePath";

const REG_COOKIE = "reg_form_data";
const PAYMENT_COOKIE = "reg_payment_data";

interface GatewayConfig {
  stripe: { enabled: boolean; mode: "test" | "live" | null; publishableKey: string };
  paypal: { enabled: boolean; mode: "test" | "live" | null };
}

function getPaymentCookie(): Record<string, unknown> | null {
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${PAYMENT_COOKIE}=`));
  if (!match) return null;
  try {
    return JSON.parse(atob(decodeURIComponent(match.split("=").slice(1).join("="))));
  } catch { return null; }
}

function clearRegCookies() {
  document.cookie = `${REG_COOKIE}=;path=/;expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  document.cookie = `${PAYMENT_COOKIE}=;path=/;expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

interface RegistrationData {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  registrationType: string;
  registrationPrice: number;
  participants: number;
  totalRegistrationPrice: number;
  accommodationLabel: string;
  accommodationPrice: number;
  accompanyingCount: number;
  accompanyingPrice: number;
  totalPrice: number;
}

function decodeData(decoded: Record<string, unknown>): RegistrationData {
  return {
    id: String(decoded.id || ""),
    name: String(decoded.name || "N/A"),
    email: String(decoded.email || "N/A"),
    phone: String(decoded.phone || "N/A"),
    country: String(decoded.country || "N/A"),
    registrationType: String(decoded.type || "N/A"),
    registrationPrice: Number(decoded.price) || 0,
    participants: Number(decoded.participants) || 1,
    totalRegistrationPrice: Number(decoded.totalReg) || 0,
    accommodationLabel: String(decoded.accomLabel || ""),
    accommodationPrice: Number(decoded.accomPrice) || 0,
    accompanyingCount: Number(decoded.accompanying) || 0,
    accompanyingPrice: Number(decoded.accompanyingTotal) || 0,
    totalPrice: Number(decoded.total) || 0,
  };
}

/** Update registration via PUT before payment redirect */
async function updateRegistration(data: RegistrationData, gateway: string) {
  const res = await fetch(withBase("/api/form-submissions/register"), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      form_type: "register",
      id: data.id,
      payment_gateway: gateway,
      payment_status: "pending",
      name: data.name,
      email: data.email,
      phone: data.phone,
      country: data.country,
      participation_type: data.registrationType,
      registration_fee_per_participant: data.registrationPrice,
      participants: data.participants,
      total_registration_price: data.totalRegistrationPrice,
      accommodation_label: data.accommodationLabel,
      accommodation_price: data.accommodationPrice,
      accompanying_count: data.accompanyingCount,
      accompanying_price: data.accompanyingPrice,
      total_price: data.totalPrice,
    }),
  });
  return res.json();
}

function PaymentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [gatewayConfig, setGatewayConfig] = useState<GatewayConfig | null>(null);
  const [configLoading, setConfigLoading] = useState(true);
  const [data, setData] = useState<RegistrationData | null>(null);
  const [dataLoaded, setDataLoaded] = useState(false);

  // Read cookie on client only to avoid hydration mismatch
  useEffect(() => {
    try {
      const cookie = getPaymentCookie();
      if (cookie) setData(decodeData(cookie));
    } catch { /* fall through */ }
    setDataLoaded(true);
  }, []);

  // Fetch gateway config from API
  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch(withBase("/api/payments/gateway-config"));
        const json = await res.json();
        if (json.success) {
          setGatewayConfig({ stripe: json.stripe, paypal: json.paypal });
        }
      } catch (err) {
        console.error("Failed to load gateway config:", err);
      } finally {
        setConfigLoading(false);
      }
    }
    loadConfig();
  }, []);

  // Redirect to register page if no registration data
  useEffect(() => {
    if (dataLoaded && !data) {
      router.replace("/register");
    }
  }, [data, dataLoaded, router]);

  // Show cancellation message if redirected back from gateway
  useEffect(() => {
    if (searchParams.get("cancelled") === "true") {
      setStatusMsg({ type: "error", message: "Payment was cancelled. You can try again below." });
    }
  }, [searchParams]);

  const isTestMode = gatewayConfig?.stripe?.mode === "test" || gatewayConfig?.paypal?.mode === "test";

  // ── Stripe Flow ──
  const handleStripe = useCallback(async () => {
    if (!data) return;
    setProcessing(true);
    setStatusMsg(null);
    try {
      const res = await fetch(withBase("/api/payments/stripe/create-session"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: data.totalPrice,
          currency: "usd",
          registrationType: data.registrationType,
          registrationId: data.id,
          email: data.email,
          name: data.name,
        }),
      });
      const result = await res.json();
      if (result.success && result.url) {
        await updateRegistration(data, "stripe");
        window.location.href = result.url;
      } else {
        setStatusMsg({ type: "error", message: result.message || "Failed to initiate Stripe payment." });
      }
    } catch {
      setStatusMsg({ type: "error", message: "Network error. Please try again." });
    } finally {
      setProcessing(false);
    }
  }, [data]);

  // ── PayPal Flow ──
  const handlePayPal = useCallback(async () => {
    if (!data) return;
    setProcessing(true);
    setStatusMsg(null);
    try {
      const createRes = await fetch(withBase("/api/payments/paypal/create-order"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: data.totalPrice,
          currency: "USD",
          registrationType: data.registrationType,
          registrationId: data.id,
        }),
      });
      const createResult = await createRes.json();

      if (!createResult.success || !createResult.orderId) {
        setStatusMsg({ type: "error", message: createResult.message || "Failed to create PayPal order." });
        return;
      }

      await updateRegistration(data, "paypal");

      if (createResult.approvalUrl) {
        window.location.href = createResult.approvalUrl;
      } else {
        const isSandbox = gatewayConfig?.paypal?.mode === "live" ? "" : "sandbox.";
        window.location.href = `https://www.${isSandbox}paypal.com/checkoutnow?token=${createResult.orderId}`;
      }
    } catch {
      setStatusMsg({ type: "error", message: "Network error. Please try again." });
    } finally {
      setProcessing(false);
    }
  }, [data, gatewayConfig]);

  if (!dataLoaded || configLoading) {
    return (
      <div className="text-center p-t-40 p-b-40">
        <p>Loading payment details...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center p-t-40 p-b-40">
        <p>No registration data found. Redirecting...</p>
      </div>
    );
  }

  const stripeEnabled = gatewayConfig?.stripe?.enabled ?? false;
  const paypalEnabled = gatewayConfig?.paypal?.enabled ?? false;
  const btnDisabled = processing;

  if (!stripeEnabled && !paypalEnabled) {
    return (
      <div className="order-box m-b-40">
        <div
          style={{
            background: "#fff3cd",
            border: "1px solid #ffc107",
            borderRadius: 6,
            padding: "16px 24px",
            fontSize: 15,
            color: "#856404",
            textAlign: "center",
          }}
        >
          Payment gateways are currently not configured. Please contact the conference organizer.
        </div>
      </div>
    );
  }

  return (
    <div className="order-box m-b-40">
      {/* Alert */}
      <div
        style={{
          background: "linear-gradient(135deg, #fef9e7 0%, #fdf2d1 100%)",
          border: "1px solid #e0c97f",
          borderRadius: 6,
          padding: "16px 24px",
          marginBottom: 30,
          fontSize: 15,
          color: "#5a4a1e",
        }}
      >
        Your registration has been filed for <strong>USD {data.totalPrice.toFixed(2)}</strong>. Please check the details of the payment below.
      </div>

      {/* Test mode banner - only shown when test mode is active */}
      {isTestMode && (
        <div
          style={{
            background: "#fff3cd",
            border: "1px solid #ffc107",
            borderRadius: 4,
            padding: "8px 16px",
            marginBottom: 20,
            fontSize: 13,
            color: "#856404",
            textAlign: "center",
          }}
        >
          <strong>TEST MODE</strong> — Payments are in sandbox/test mode. No real charges will be made.
        </div>
      )}

      {processing && (
        <div style={{ textAlign: "center", marginBottom: 20, fontSize: 14, color: "#666" }}>
          Processing payment...
        </div>
      )}
      {statusMsg && (
        <div
          style={{
            padding: "10px 16px",
            marginBottom: 20,
            borderRadius: 4,
            fontSize: 14,
            background: statusMsg.type === "success" ? "#f0faf2" : "#fef2f2",
            color: statusMsg.type === "success" ? "#2d6a3f" : "#991b1b",
            border: `1px solid ${statusMsg.type === "success" ? "#b8e6c4" : "#fca5a5"}`,
          }}
        >
          {statusMsg.message}
        </div>
      )}

      <div className="row">
        {/* Registration Details Table */}
        <div className="col-md-8">
          <div className="table-responsive">
            <table className="table table-bordered" style={{ fontSize: 14 }}>
              <thead>
                <tr>
                  <th
                    colSpan={2}
                    className="r-detailes"
                    style={{
                      background: "#f8f8f8",
                      border: "1px solid #cfcfcf",
                      fontWeight: 700,
                      fontSize: 15,
                      padding: "12px 15px",
                    }}
                  >
                    Registration Details
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ width: "40%", fontWeight: 500 }}>Name:</td>
                  <td>{data.name}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 500 }}>Email:</td>
                  <td>{data.email}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 500 }}>Phone:</td>
                  <td>{data.phone}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 500 }}>Country:</td>
                  <td>{data.country}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 500 }}>Registration Type:</td>
                  <td>{data.registrationType}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 500 }}>Registration Price:</td>
                  <td>${data.registrationPrice.toFixed(2)}</td>
                </tr>
                <tr>
                  <td style={{ fontWeight: 500 }}>Participants:</td>
                  <td>{data.participants}</td>
                </tr>
                <tr style={{ backgroundColor: "#ddd" }}>
                  <td style={{ fontWeight: 600 }}>Total Registration Price:</td>
                  <td>${data.totalRegistrationPrice.toFixed(2)}</td>
                </tr>
                {data.accompanyingCount > 0 && (
                  <tr>
                    <td style={{ fontWeight: 500 }}>Accompanying Persons ({data.accompanyingCount}):</td>
                    <td>${data.accompanyingPrice.toFixed(2)}</td>
                  </tr>
                )}
                {data.accommodationPrice > 0 && (
                  <tr>
                    <td style={{ fontWeight: 500 }}>Accommodation ({data.accommodationLabel}):</td>
                    <td>${data.accommodationPrice.toFixed(2)}</td>
                  </tr>
                )}
                <tr>
                  <td style={{ fontWeight: 600 }}>Total Price</td>
                  <td>
                    <span style={{ fontSize: 20, fontWeight: 700 }}>${data.totalPrice.toFixed(2)}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Payment Icons Sidebar */}
        <div className="col-md-4">
          <div style={{ marginLeft: 20 }}>
            <div style={{ marginBottom: 15 }}>
              <img src={withBase("/images/ssl-new.png")} alt="Secure Site Seal" style={{ maxWidth: "100%", height: "auto" }} />
            </div>
            <div style={{ marginBottom: 15 }}>
              <img src={withBase("/images/payment-icons.png")} alt="Accepted Payment Methods" style={{ maxWidth: 260, height: "auto" }} />
            </div>
            <div>
              <img src={withBase("/images/stripe-payment.png")} alt="Stripe Payment Methods" style={{ maxWidth: 260, height: "auto" }} />
            </div>
          </div>
        </div>
      </div>

      {/* Payment Options */}
      <div className="row" style={{ borderBottom: "1px solid #ddd", paddingBottom: 30 }}>
        <div className="col-md-8">
          <div
            className="pay-option-heading"
            style={{
              padding: "10px 12px",
              background: "#eee",
              border: "1px solid #ddd",
              marginBottom: 20,
              fontWeight: 600,
              fontSize: 15,
            }}
          >
            Payment Options
          </div>

          <div className="row" style={{ display: "flex", alignItems: "stretch", justifyContent: "center" }}>
            {/* PayPal */}
            {paypalEnabled && (
              <div className={stripeEnabled ? "col-md-5 col-xs-12" : "col-md-8 col-xs-12"} style={{ minWidth: 290 }}>
                <div
                  style={{
                    border: "1px solid #ddd",
                    borderRadius: 6,
                    padding: "20px 15px 15px",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}
                >
                  <div style={{ borderBottom: "1px solid #ccc", width: "100%", paddingBottom: 10, marginBottom: 15 }}>
                    <h3 style={{ color: "#253b80", fontSize: 18, textAlign: "center", margin: 0, fontWeight: 600 }}>
                      Pay with PayPal
                    </h3>
                  </div>
                  <p style={{ color: "#555", fontSize: 14, textAlign: "center", lineHeight: 1.4, marginBottom: 20 }}>
                    Please select any of the below options to complete the payment.
                  </p>
                  <button
                    type="button"
                    disabled={btnDisabled}
                    onClick={handlePayPal}
                    style={{
                      width: "100%",
                      maxWidth: 220,
                      padding: "12px 20px",
                      backgroundColor: "#ffc439",
                      border: "none",
                      borderRadius: 5,
                      cursor: btnDisabled ? "not-allowed" : "pointer",
                      fontSize: 16,
                      fontWeight: 700,
                      color: "#253b80",
                      marginBottom: 10,
                      fontStyle: "italic",
                      letterSpacing: 0.5,
                      opacity: btnDisabled ? 0.6 : 1,
                    }}
                  >
                    <span style={{ color: "#253b80" }}>Pay</span>
                    <span style={{ color: "#179bd7" }}>Pal</span>
                  </button>
                  <button
                    type="button"
                    disabled={btnDisabled}
                    onClick={handlePayPal}
                    style={{
                      width: "100%",
                      maxWidth: 220,
                      padding: "10px 20px",
                      backgroundColor: "#2c2e2f",
                      border: "none",
                      borderRadius: 5,
                      cursor: btnDisabled ? "not-allowed" : "pointer",
                      fontSize: 14,
                      fontWeight: 500,
                      color: "#fff",
                      marginBottom: 10,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      opacity: btnDisabled ? 0.6 : 1,
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2" /><line x1="1" y1="10" x2="23" y2="10" /></svg>
                    Debit or Credit Card
                  </button>
                  <p style={{ color: "#999", fontSize: 11, marginTop: 8, marginBottom: 0 }}>
                    Powered by <strong style={{ color: "#253b80", fontStyle: "italic" }}>PayPal</strong>
                  </p>
                </div>
              </div>
            )}

            {/* OR divider - only when both are enabled */}
            {paypalEnabled && stripeEnabled && (
              <div className="col-md-2" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontSize: 14, color: "#888", fontWeight: 500 }}>(OR)</span>
              </div>
            )}

            {/* Stripe */}
            {stripeEnabled && (
              <div className={paypalEnabled ? "col-md-5 col-xs-12" : "col-md-8 col-xs-12"} style={{ minWidth: 290 }}>
                <div
                  style={{
                    border: "1px solid #ddd",
                    borderRadius: 6,
                    padding: "20px 15px 15px",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}
                >
                  <div style={{ borderBottom: "1px solid #ccc", width: "100%", paddingBottom: 10, marginBottom: 15 }}>
                    <h3 style={{ color: "#635bff", fontSize: 18, textAlign: "center", margin: 0, fontWeight: 600 }}>
                      Pay with Stripe
                    </h3>
                  </div>
                  <p style={{ color: "#555", fontSize: 14, textAlign: "center", lineHeight: 1.4, marginBottom: 20 }}>
                    Please select the below option to complete the payment.
                  </p>
                  <button
                    type="button"
                    disabled={btnDisabled}
                    onClick={handleStripe}
                    style={{
                      padding: "10px 30px",
                      backgroundColor: "#635bff",
                      border: "none",
                      borderRadius: 5,
                      cursor: btnDisabled ? "not-allowed" : "pointer",
                      fontSize: 14,
                      fontWeight: 600,
                      color: "#fff",
                      marginBottom: 15,
                      opacity: btnDisabled ? 0.6 : 1,
                    }}
                  >
                    Pay with Card
                  </button>
                  <div style={{ marginTop: "auto" }}>
                    <img src={withBase("/images/powered_stripe.png")} alt="Powered by Stripe" style={{ height: 26 }} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer notes */}
      <div style={{ marginTop: 40, paddingTop: 20, borderTop: "1px solid #ddd" }}>
        <h5 style={{ fontWeight: 700, marginBottom: 15 }}>
          Thank you for your interest towards our magnus group conferences.
        </h5>
        <ul style={{ listStyle: "none", paddingLeft: 0, fontSize: 14, color: "#555", lineHeight: 2 }}>
          <li>
            <span style={{ marginRight: 6 }}>&gt;</span>
            If you are facing problem while making payment, please delete your browser cookies and try again.
          </li>
          <li>
            <span style={{ marginRight: 6 }}>&gt;</span>
            This site may not support Internet Explorer.
          </li>
        </ul>
        <p style={{ fontSize: 13, color: "#c0392b", marginTop: 10 }}>
          <strong>Note:</strong> If the payment is processed through Credit/Debit Card, The Card statement will be shown on the name of Magnus Group.
        </p>
      </div>
    </div>
  );
}

export default function PaymentClient() {
  return (
    <Suspense
      fallback={
        <div className="text-center p-t-40 p-b-40">
          <p>Loading payment details...</p>
        </div>
      }
    >
      <PaymentContent />
    </Suspense>
  );
}
