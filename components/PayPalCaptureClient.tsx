"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { withBase } from "@/lib/basePath";

const REG_COOKIE = "reg_form_data";
const PAYMENT_COOKIE = "reg_payment_data";

function clearRegCookies() {
  document.cookie = `${REG_COOKIE}=;path=/;expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  document.cookie = `${PAYMENT_COOKIE}=;path=/;expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

function CaptureContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"processing" | "success" | "error">("processing");
  const [message, setMessage] = useState("Capturing your PayPal payment...");

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      setStatus("error");
      setMessage("No payment token found. Please try again.");
      return;
    }

    async function captureOrder() {
      try {
        const res = await fetch(withBase("/api/payments/paypal/capture-order"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: token }),
        });
        const result = await res.json();

        if (result.success) {
          setStatus("success");
          setMessage("Payment completed successfully!");
          const txnId = result.transactionId || result.orderId || "";
          // Redirect to success page after a short delay (cookies cleared there after update)
          setTimeout(() => {
            router.replace(`/register/payment/success?gateway=paypal&transaction_id=${txnId}`);
          }, 1500);
        } else {
          setStatus("error");
          setMessage(result.message || "Payment capture failed. Please contact support.");
        }
      } catch {
        setStatus("error");
        setMessage("Network error while processing payment. Please contact support.");
      }
    }

    captureOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ textAlign: "center", padding: "60px 20px" }}>
      {status === "processing" && (
        <>
          <div
            style={{
              width: 50,
              height: 50,
              border: "4px solid #e0e0e0",
              borderTop: "4px solid #253b80",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              margin: "0 auto 24px",
            }}
          />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </>
      )}

      {status === "success" && (
        <div
          style={{
            width: 70,
            height: 70,
            borderRadius: "50%",
            border: "3px solid #7ec88b",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 24px",
          }}
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#7ec88b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
      )}

      {status === "error" && (
        <div
          style={{
            width: 70,
            height: 70,
            borderRadius: "50%",
            border: "3px solid #dc3545",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 24px",
          }}
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#dc3545" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </div>
      )}

      <h3 style={{ fontSize: 22, fontWeight: 600, color: status === "error" ? "#dc3545" : "#333", marginBottom: 12 }}>
        {status === "processing" ? "Processing Payment" : status === "success" ? "Payment Successful" : "Payment Failed"}
      </h3>
      <p style={{ fontSize: 15, color: "#666" }}>{message}</p>

      {status === "error" && (
        <div style={{ marginTop: 24 }}>
          <a
            href={withBase("/register/payment")}
            style={{
              display: "inline-block",
              padding: "10px 30px",
              backgroundColor: "#6c5ce7",
              color: "#fff",
              borderRadius: 6,
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 600,
              marginRight: 10,
            }}
          >
            Try Again
          </a>
          <a
            href={withBase("/")}
            style={{
              display: "inline-block",
              padding: "10px 30px",
              backgroundColor: "#eee",
              color: "#333",
              borderRadius: 6,
              textDecoration: "none",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            Back to Home
          </a>
        </div>
      )}
    </div>
  );
}

export default function PayPalCaptureClient() {
  return (
    <Suspense
      fallback={
        <div className="text-center p-t-40 p-b-40">
          <p>Processing payment...</p>
        </div>
      }
    >
      <CaptureContent />
    </Suspense>
  );
}
