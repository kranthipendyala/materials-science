"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { withBase } from "@/lib/basePath";

const REG_COOKIE = "reg_form_data";
const PAYMENT_COOKIE = "reg_payment_data";

function clearRegCookies() {
  document.cookie = `${REG_COOKIE}=;path=/;expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  document.cookie = `${PAYMENT_COOKIE}=;path=/;expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

interface ReceiptData {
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
  accommodationPricePerNight: number;
  accommodationTotal: number;
  nights: number;
  checkinDate: string;
  checkoutDate: string;
  accompanyingCount: number;
  accompanyingPriceEach: number;
  accompanyingTotal: number;
  totalPrice: number;
}

function getPaymentCookie(): Record<string, unknown> | null {
  const match = document.cookie.split("; ").find((c) => c.startsWith(`${PAYMENT_COOKIE}=`));
  if (!match) return null;
  try {
    return JSON.parse(atob(decodeURIComponent(match.split("=").slice(1).join("="))));
  } catch { return null; }
}

function decodeReceipt(decoded: Record<string, unknown>): ReceiptData {
  return {
    id: String(decoded.id || ""),
    name: String(decoded.name || ""),
    email: String(decoded.email || ""),
    phone: String(decoded.phone || ""),
    country: String(decoded.country || ""),
    registrationType: String(decoded.type || ""),
    registrationPrice: Number(decoded.price) || 0,
    participants: Number(decoded.participants) || 1,
    totalRegistrationPrice: Number(decoded.totalReg) || 0,
    accommodationLabel: String(decoded.accomLabel || ""),
    accommodationPricePerNight: Number(decoded.accomPricePerNight) || 0,
    accommodationTotal: Number(decoded.accomPrice) || 0,
    nights: Number(decoded.nights) || 0,
    checkinDate: String(decoded.checkin || ""),
    checkoutDate: String(decoded.checkout || ""),
    accompanyingCount: Number(decoded.accompanying) || 0,
    accompanyingPriceEach: Number(decoded.accompanyingPriceEach) || 0,
    accompanyingTotal: Number(decoded.accompanyingTotal) || 0,
    totalPrice: Number(decoded.total) || 0,
  };
}

function formatDate(d: Date): string {
  return d.toLocaleString("en-US", {
    year: "numeric", month: "short", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });
}

function gatewayLabel(g: string): string {
  if (g === "stripe") return "Stripe";
  if (g === "paypal") return "PayPal";
  return g.charAt(0).toUpperCase() + g.slice(1);
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const gateway = searchParams.get("gateway") || "unknown";
  const sessionId = searchParams.get("session_id") || "";
  const transactionId = searchParams.get("transaction_id") || "";
  const [txnId, setTxnId] = useState(transactionId);
  const [updating, setUpdating] = useState(true);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [paidAmount, setPaidAmount] = useState<number | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [paymentDate, setPaymentDate] = useState<Date | null>(null);

  useEffect(() => {
    // Initialise the date after mount so server-rendered HTML doesn't
    // contain a clock/locale-dependent string that won't match hydration.
    setPaymentDate(new Date());
    try {
      const cookie = getPaymentCookie();
      if (cookie) setReceipt(decodeReceipt(cookie));
    } catch { /* fall through */ }

    async function verify() {
      try {
        if (gateway === "stripe" && sessionId) {
          const verifyRes = await fetch(withBase("/api/payments/stripe/verify-session"), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId }),
          });
          const verifyData = await verifyRes.json();
          if (verifyData.success && verifyData.transactionId) {
            setTxnId(verifyData.transactionId);
            if (verifyData.amountTotal) setPaidAmount(verifyData.amountTotal);
            if (verifyData.currency) setCurrency(String(verifyData.currency).toUpperCase());
          }
        }
      } catch (err) {
        console.error("Failed to verify payment:", err);
      } finally {
        setUpdating(false);
        clearRegCookies();
      }
    }

    verify();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalPaid = paidAmount ?? receipt?.totalPrice ?? 0;

  return (
    <div>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #payment-receipt, #payment-receipt * { visibility: visible; }
          #payment-receipt { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div style={{ textAlign: "center", padding: "20px 20px 0" }}>
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: "50%",
            border: "3px solid #7ec88b",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 24px",
          }}
        >
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#7ec88b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>

        <h2 style={{ color: "#2d6a3f", fontSize: 28, fontWeight: 700, marginBottom: 12 }}>
          Payment Successful!
        </h2>
        <p style={{ fontSize: 15, color: "#555", maxWidth: 560, margin: "0 auto 8px", lineHeight: 1.6 }}>
          Your payment via <strong>{gatewayLabel(gateway)}</strong> has been processed successfully.
          A confirmation email will be sent to your registered email address.
        </p>
        {updating && (
          <p style={{ fontSize: 13, color: "#888", marginBottom: 0 }}>Confirming payment details...</p>
        )}
      </div>

      {/* Receipt */}
      <div
        id="payment-receipt"
        style={{
          maxWidth: 720,
          margin: "30px auto 20px",
          background: "#fff",
          border: "1px solid #d9d9d9",
          borderRadius: 8,
          padding: "30px 32px",
          fontSize: 14,
          color: "#333",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            borderBottom: "2px solid #2d6a3f",
            paddingBottom: 16,
            marginBottom: 20,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#2d6a3f" }}>
              Payment Receipt
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#777" }} suppressHydrationWarning>
              Date: {paymentDate ? formatDate(paymentDate) : ""}
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <span
              style={{
                display: "inline-block",
                padding: "4px 12px",
                background: "#e8f6ec",
                color: "#2d6a3f",
                border: "1px solid #b8e6c4",
                borderRadius: 12,
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: 0.3,
              }}
            >
              PAID
            </span>
          </div>
        </div>

        {/* Payment summary */}
        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 24 }}>
          <tbody>
            <tr>
              <td style={{ padding: "8px 0", fontWeight: 500, color: "#666", width: "40%" }}>Payment Gateway:</td>
              <td style={{ padding: "8px 0" }}>{gatewayLabel(gateway)}</td>
            </tr>
            {txnId && (
              <tr>
                <td style={{ padding: "8px 0", fontWeight: 500, color: "#666" }}>Transaction ID:</td>
                <td style={{ padding: "8px 0", fontFamily: "monospace", fontSize: 13 }}>{txnId}</td>
              </tr>
            )}
            {receipt?.id && (
              <tr>
                <td style={{ padding: "8px 0", fontWeight: 500, color: "#666" }}>Registration ID:</td>
                <td style={{ padding: "8px 0", fontFamily: "monospace", fontSize: 13 }}>{receipt.id}</td>
              </tr>
            )}
            <tr>
              <td style={{ padding: "8px 0", fontWeight: 500, color: "#666" }}>Amount Paid:</td>
              <td style={{ padding: "8px 0", fontSize: 18, fontWeight: 700, color: "#2d6a3f" }}>
                {currency} ${totalPaid.toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>

        {receipt && (
          <>
            {/* Customer details */}
            <h4 style={{ fontSize: 15, fontWeight: 700, color: "#333", marginBottom: 10, paddingBottom: 6, borderBottom: "1px solid #eee" }}>
              Customer Details
            </h4>
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 24 }}>
              <tbody>
                {receipt.name && (
                  <tr>
                    <td style={{ padding: "6px 0", fontWeight: 500, color: "#666", width: "40%" }}>Name:</td>
                    <td style={{ padding: "6px 0" }}>{receipt.name}</td>
                  </tr>
                )}
                {receipt.email && (
                  <tr>
                    <td style={{ padding: "6px 0", fontWeight: 500, color: "#666" }}>Email:</td>
                    <td style={{ padding: "6px 0" }}>{receipt.email}</td>
                  </tr>
                )}
                {receipt.phone && (
                  <tr>
                    <td style={{ padding: "6px 0", fontWeight: 500, color: "#666" }}>Phone:</td>
                    <td style={{ padding: "6px 0" }}>{receipt.phone}</td>
                  </tr>
                )}
                {receipt.country && (
                  <tr>
                    <td style={{ padding: "6px 0", fontWeight: 500, color: "#666" }}>Country:</td>
                    <td style={{ padding: "6px 0" }}>{receipt.country}</td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Itemized breakdown */}
            <h4 style={{ fontSize: 15, fontWeight: 700, color: "#333", marginBottom: 10, paddingBottom: 6, borderBottom: "1px solid #eee" }}>
              Order Summary
            </h4>
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 12, fontSize: 14 }}>
              <thead>
                <tr style={{ background: "#f8f8f8" }}>
                  <th style={{ padding: "10px 12px", textAlign: "left", border: "1px solid #e5e5e5", fontWeight: 600 }}>Item</th>
                  <th style={{ padding: "10px 12px", textAlign: "right", border: "1px solid #e5e5e5", fontWeight: 600, width: 140 }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ padding: "10px 12px", border: "1px solid #e5e5e5" }}>
                    <div>{receipt.registrationType || "Registration"}</div>
                    {receipt.participants > 0 && (
                      <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>
                        ${receipt.registrationPrice.toFixed(2)} × {receipt.participants} participant{receipt.participants > 1 ? "s" : ""}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: "10px 12px", border: "1px solid #e5e5e5", textAlign: "right" }}>
                    ${receipt.totalRegistrationPrice.toFixed(2)}
                  </td>
                </tr>
                {receipt.accompanyingCount > 0 && (
                  <tr>
                    <td style={{ padding: "10px 12px", border: "1px solid #e5e5e5" }}>
                      <div>Accompanying Person{receipt.accompanyingCount > 1 ? "s" : ""}</div>
                      <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>
                        ${receipt.accompanyingPriceEach.toFixed(2)} × {receipt.accompanyingCount}
                      </div>
                    </td>
                    <td style={{ padding: "10px 12px", border: "1px solid #e5e5e5", textAlign: "right" }}>
                      ${receipt.accompanyingTotal.toFixed(2)}
                    </td>
                  </tr>
                )}
                {receipt.accommodationTotal > 0 && (
                  <tr>
                    <td style={{ padding: "10px 12px", border: "1px solid #e5e5e5" }}>
                      <div>Accommodation{receipt.accommodationLabel ? ` (${receipt.accommodationLabel})` : ""}</div>
                      {receipt.nights > 0 && (
                        <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>
                          ${receipt.accommodationPricePerNight.toFixed(2)} × {receipt.nights} night{receipt.nights > 1 ? "s" : ""}
                          {receipt.checkinDate && receipt.checkoutDate && (
                            <> &middot; {receipt.checkinDate} → {receipt.checkoutDate}</>
                          )}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "10px 12px", border: "1px solid #e5e5e5", textAlign: "right" }}>
                      ${receipt.accommodationTotal.toFixed(2)}
                    </td>
                  </tr>
                )}
                <tr style={{ background: "#f0faf2" }}>
                  <td style={{ padding: "12px", border: "1px solid #b8e6c4", fontWeight: 700, fontSize: 15 }}>
                    Total Paid
                  </td>
                  <td style={{ padding: "12px", border: "1px solid #b8e6c4", textAlign: "right", fontWeight: 700, fontSize: 16, color: "#2d6a3f" }}>
                    {currency} ${totalPaid.toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </>
        )}

        <p style={{ fontSize: 12, color: "#999", textAlign: "center", marginTop: 20, marginBottom: 0, lineHeight: 1.6 }}>
          This is a computer-generated receipt. For any queries, please contact the conference secretary.
        </p>
      </div>

      {/* Action buttons */}
      <div className="no-print" style={{ textAlign: "center", marginTop: 24, marginBottom: 30 }}>
        <button
          type="button"
          onClick={() => window.print()}
          style={{
            display: "inline-block",
            padding: "12px 32px",
            backgroundColor: "#2d6a3f",
            color: "#fff",
            border: "none",
            borderRadius: 6,
            fontSize: 15,
            fontWeight: 600,
            cursor: "pointer",
            marginRight: 12,
          }}
        >
          Print Receipt
        </button>
        <a
          href={withBase("/")}
          style={{
            display: "inline-block",
            padding: "12px 32px",
            backgroundColor: "#6c5ce7",
            color: "#fff",
            borderRadius: 6,
            textDecoration: "none",
            fontSize: 15,
            fontWeight: 600,
          }}
        >
          Back to Home
        </a>
      </div>

      {/* What happens next */}
      <div className="no-print">
        <div
          style={{
            background: "#f0faf2",
            border: "1px solid #b8e6c4",
            borderRadius: 8,
            padding: "16px 24px",
            maxWidth: 720,
            margin: "0 auto 30px",
            fontSize: 14,
            color: "#2d6a3f",
            lineHeight: 1.6,
          }}
        >
          <strong>What happens next?</strong>
          <ul style={{ textAlign: "left", paddingLeft: 20, marginTop: 8, marginBottom: 0 }}>
            <li>You will receive a confirmation email with your registration details</li>
            <li>Your registration certificate will be available closer to the conference date</li>
            <li>For any queries, please contact the conference secretary</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessClient() {
  return (
    <Suspense
      fallback={
        <div className="text-center p-t-40 p-b-40">
          <p>Loading...</p>
        </div>
      }
    >
      <SuccessContent />
    </Suspense>
  );
}
