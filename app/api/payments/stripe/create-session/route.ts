import { NextRequest, NextResponse } from "next/server";
import { getConfShortName, getRegistrationPrices, resolveGatewayCredentials } from "@/lib/cms";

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
    const body = await req.json();
    const { amount, currency, registrationType, registrationId, email, name } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json({ success: false, message: "Invalid amount" }, { status: 400 });
    }

    if (!email) {
      return NextResponse.json({ success: false, message: "Missing email address" }, { status: 400 });
    }

    const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const stripe = await getStripeWithKey();

    const shortName = await getConfShortName();
    const productName = registrationType ? `${shortName} - ${registrationType}` : shortName;
    const invoiceId = registrationId || "pending";
    const paymentDescription = `${shortName}${registrationType ? ` | ${registrationType}` : ""} - Invoice# ${invoiceId}`;

    const sharedMetadata: Record<string, string> = {
      event: shortName,
      invoice_id: invoiceId,
      registration_id: invoiceId,
      registration_type: registrationType || "",
      customer_name: name || "",
    };

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: email,
      customer_creation: "always",
      line_items: [
        {
          price_data: {
            currency: currency || "usd",
            product_data: {
              name: productName,
              description: paymentDescription,
              metadata: { registration_id: invoiceId },
            },
            unit_amount: Math.round(amount * 100),
          },
          quantity: 1,
        },
      ],
      payment_intent_data: {
        description: paymentDescription,
        metadata: sharedMetadata,
      },
      metadata: sharedMetadata,
      success_url: `${origin}/register/payment/success?session_id={CHECKOUT_SESSION_ID}&gateway=stripe`,
      cancel_url: `${origin}/register/payment?cancelled=true`,
    });

    return NextResponse.json({ success: true, sessionId: session.id, url: session.url });
  } catch (err) {
    console.error("Stripe session error:", err);
    const message = err instanceof Error ? err.message : "Failed to create payment session";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
