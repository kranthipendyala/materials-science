import { NextRequest, NextResponse } from "next/server";
import { getRegistrationPrices, resolveGatewayCredentials } from "@/lib/cms";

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

      // Webhook + email are sent by the register PUT endpoint to avoid duplicates

      return NextResponse.json({
        success: true,
        transactionId,
        status: session.payment_status,
        customerEmail: session.customer_email,
        amountTotal: session.amount_total ? session.amount_total / 100 : 0,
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
