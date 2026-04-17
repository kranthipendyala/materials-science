"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";

const REG_COOKIE = "reg_form_data";
const PAYMENT_COOKIE = "reg_payment_data";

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

async function updateRegistrationCompleted(
  id: string,
  gateway: string,
  transactionId: string,
  paymentData: Record<string, unknown>,
) {
  const res = await fetch("/api/form-submissions/register", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      form_type: "register",
      id,
      payment_gateway: gateway,
      payment_status: "completed",
      transaction_id: transactionId,
      name: paymentData.name || "",
      email: paymentData.email || "",
      total_price: paymentData.total || "",
      pc_id: paymentData.pc_id || "",
      conference_id: paymentData.conference_id || "",
    }),
  });
  return res.json();
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const gateway = searchParams.get("gateway") || "unknown";
  const sessionId = searchParams.get("session_id") || "";
  const transactionId = searchParams.get("transaction_id") || "";
  const [txnId, setTxnId] = useState(transactionId);
  const [updating, setUpdating] = useState(true);

  useEffect(() => {
    async function verifyAndUpdate() {
      const cookie = getPaymentCookie();
      const regId = cookie?.id ? String(cookie.id) : "";

      try {
        if (gateway === "stripe" && sessionId) {
          // Verify Stripe session and get transaction ID
          const verifyRes = await fetch("/api/payments/stripe/verify-session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sessionId }),
          });
          const verifyData = await verifyRes.json();

          if (verifyData.success && verifyData.transactionId) {
            setTxnId(verifyData.transactionId);
            // Update registration with transaction ID
            if (regId) {
              await updateRegistrationCompleted(regId, "stripe", verifyData.transactionId, cookie || {});
            }
          }
        } else if (gateway === "paypal" && transactionId) {
          // PayPal transaction ID already passed via URL
          if (regId) {
            await updateRegistrationCompleted(regId, "paypal", transactionId, cookie || {});
          }
        }
      } catch (err) {
        console.error("Failed to update registration with transaction ID:", err);
      } finally {
        setUpdating(false);
        clearRegCookies();
      }
    }

    verifyAndUpdate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ textAlign: "center", padding: "40px 20px" }}>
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

      <h2 style={{ color: "#2d6a3f", fontSize: 28, fontWeight: 700, marginBottom: 16 }}>
        Payment Successful!
      </h2>

      <p style={{ fontSize: 16, color: "#555", maxWidth: 500, margin: "0 auto 24px", lineHeight: 1.6 }}>
        Your payment via <strong style={{ textTransform: "capitalize" }}>{gateway}</strong> has been processed successfully.
        A confirmation email will be sent to your registered email address.
      </p>

      {txnId && (
        <div
          style={{
            background: "#f8f9fa",
            border: "1px solid #dee2e6",
            borderRadius: 8,
            padding: "12px 24px",
            maxWidth: 500,
            margin: "0 auto 20px",
            fontSize: 14,
            color: "#333",
          }}
        >
          <strong>Transaction ID:</strong>{" "}
          <span style={{ fontFamily: "monospace", fontSize: 13 }}>{txnId}</span>
        </div>
      )}

      {updating && (
        <p style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>Confirming payment details...</p>
      )}

      <div
        style={{
          background: "#f0faf2",
          border: "1px solid #b8e6c4",
          borderRadius: 8,
          padding: "16px 24px",
          maxWidth: 500,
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

      <a
        href="/"
        style={{
          display: "inline-block",
          padding: "12px 40px",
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
