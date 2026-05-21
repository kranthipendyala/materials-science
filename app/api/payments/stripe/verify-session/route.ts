import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { cmsGet, cmsPut, getRegistrationPrices, resolveGatewayCredentials } from "@/lib/cms";
import { sendAdminEmail, getTeamName } from "@/lib/email/send";
import { paymentReceivedTemplate } from "@/lib/email/templates";
import { webhookPaymentStatus, sendTeamsNotification } from "@/lib/webhook";
import { logFormError } from "@/lib/form-log";

export const dynamic = "force-dynamic";

async function getStripeWithKey() {
  const data = await getRegistrationPrices();
  const gateways = data?.payment_gateways ?? [];
  const resolved = resolveGatewayCredentials(gateways, "Stripe");

  const secretKey = resolved?.credentials["stripe_secret"] || process.env.STRIPE_SECRET_KEY;
  if (!secretKey) throw new Error("Stripe secret key not configured");

  const mod = await import("stripe");
  const Stripe = mod.default || mod;
  return new Stripe(secretKey, { apiVersion: "2026-02-25.clover" });
}

export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();

    if (!sessionId) {
      return NextResponse.json({ success: false, message: "Missing session ID" }, { status: 400 });
    }

    const stripe = await getStripeWithKey();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status === "paid") {
      const transactionId = session.payment_intent as string;
      const registrationId = session.metadata?.registration_id || "";
      const amountTotal = session.amount_total ? session.amount_total / 100 : 0;
      const currency = (session.currency || "usd").toUpperCase();

      console.log("Stripe verify paid — txnId:", transactionId);

      if (!registrationId || registrationId === "pending") {
        console.error("Stripe verify: registration_id missing from session metadata — CMS update/webhook/Teams will be skipped.");
      }

      // Trigger CMS doc update + cms_id webhook + email + Teams server-side using
      // the registration_id stored on session metadata. This avoids relying on
      // the client cookie surviving the redirect from Stripe and guarantees
      // notifications fire even if the success page never loads.
      if (registrationId && registrationId !== "pending") {
        after(async () => {
          let doc: Record<string, unknown> = {};
          try {
            const fetched = await cmsGet<{ data?: Record<string, unknown> } | Record<string, unknown>>(
              `/form-submissions/doc/${registrationId}`,
            );
            doc = ((fetched as { data?: Record<string, unknown> })?.data ?? fetched) as Record<string, unknown>;
          } catch (err) {
            console.error("Failed to fetch form-submissions doc for Stripe verify:", err);
          }

          const logBase = {
            form_type: "payment_status",
            pc_id: String(doc.pc_id || ""),
            conference_id: String(doc.conference_id || ""),
            email: String(doc.email || session.customer_email || ""),
          };

          try {
            await cmsPut(`/form-submissions/doc/${registrationId}`, {
              pay_status: "1",
              pay_type: "stripe",
              payment_gateway: "stripe",
              payment_status: "completed",
              transaction_id: transactionId,
            });
          } catch (err) {
            console.error("CMS doc update failed for Stripe verify:", err);
            logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "CMS_PUT_FAILED", request_payload: { id: registrationId, transactionId }, notes: "Stripe verify: form-submissions doc update failed" });
          }

          await Promise.allSettled([
            webhookPaymentStatus({
              pay_status: "1",
              pay_type: "Stripe",
              web_token: String(doc.register_id || registrationId),
              transaction_id: String(transactionId),
              email: String(doc.email || session.customer_email || ""),
              name: String(doc.name || session.metadata?.customer_name || ""),
              amount: amountTotal || Number(doc.total_price) || "",
              currency: currency || String(doc.currency || "USD"),
              pc_id: String(doc.pc_id || ""),
              conference_id: String(doc.conference_id || ""),
              register_id: String(doc.register_id || registrationId),
            }).catch((err) => {
              console.error("CMS webhook failed for Stripe verify:", err);
              logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "CMS_WEBHOOK_FAILED", request_payload: { id: registrationId, transactionId }, notes: "Stripe verify: cms_id webhook failed" });
            }),
            (async () => {
              try {
                const teamName = await getTeamName();
                const template = paymentReceivedTemplate({
                  gateway: "stripe",
                  transaction_id: String(transactionId),
                  amount: amountTotal || Number(doc.total_price) || undefined,
                  currency: currency || String(doc.currency || "USD"),
                  name: String(doc.name || session.metadata?.customer_name || ""),
                  email: String(doc.email || session.customer_email || ""),
                  registration_id: String(registrationId),
                }, teamName);
                await sendAdminEmail(template);
              } catch (err) {
                console.error("Email failed for Stripe verify:", err);
                logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "EMAIL_FAILED", request_payload: { id: registrationId, transactionId }, notes: "Stripe verify: payment received email failed" });
              }
            })(),
            sendTeamsNotification("Payment Received", {
              gateway: "stripe",
              status: "Successful",
              transaction_id: String(transactionId),
              register_id: String(doc.register_id || registrationId),
              name: String(doc.name || session.metadata?.customer_name || ""),
              email: String(doc.email || session.customer_email || ""),
              amount: String(amountTotal || doc.total_price || ""),
              currency: String(currency || doc.currency || "USD"),
            }).catch((err) => {
              console.error("Teams failed for Stripe verify:", err);
              logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "TEAMS_FAILED", request_payload: { id: registrationId, transactionId }, notes: "Stripe verify: Teams notification failed" });
            }),
          ]);
        });
      }

      return NextResponse.json({
        success: true,
        transactionId,
        status: session.payment_status,
        customerEmail: session.customer_email,
        amountTotal,
        currency: session.currency,
        metadata: session.metadata,
      });
    }

    return NextResponse.json({
      success: false,
      message: `Payment not completed. Status: ${session.payment_status}`,
      status: session.payment_status,
    }, { status: 400 });
  } catch (err) {
    console.error("Stripe verify session error:", err);
    const message = err instanceof Error ? err.message : "Failed to verify payment session";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
