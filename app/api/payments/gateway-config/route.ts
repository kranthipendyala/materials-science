import { NextResponse } from "next/server";
import { getRegistrationPrices, resolveGatewayCredentials } from "@/lib/cms";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getRegistrationPrices();
    const gateways = data?.payment_gateways ?? [];

    const stripe = resolveGatewayCredentials(gateways, "Stripe");
    const paypal = resolveGatewayCredentials(gateways, "PayPal");

    return NextResponse.json({
      success: true,
      stripe: stripe
        ? { enabled: true, mode: stripe.mode, publishableKey: stripe.credentials["stripe_key"] || "" }
        : { enabled: false, mode: null, publishableKey: "" },
      paypal: paypal
        ? { enabled: true, mode: paypal.mode }
        : { enabled: false, mode: null },
    });
  } catch (err) {
    console.error("Failed to fetch gateway config:", err);
    return NextResponse.json(
      { success: false, message: "Failed to load payment configuration" },
      { status: 500 },
    );
  }
}
