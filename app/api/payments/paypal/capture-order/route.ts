import { NextRequest, NextResponse } from "next/server";
import { getRegistrationPrices, resolveGatewayCredentials } from "@/lib/cms";

export const dynamic = "force-dynamic";

function findCredential(creds: Record<string, string>, ...keys: string[]): string {
  for (const key of keys) {
    if (creds[key]) return creds[key];
  }
  return "";
}

async function getPayPalConfig() {
  const data = await getRegistrationPrices();
  const gateways = data?.payment_gateways ?? [];
  const resolved = resolveGatewayCredentials(gateways, "PayPal");

  const creds = resolved?.credentials ?? {};
  const clientId = findCredential(creds, "client-id", "client_id", "clientId") || process.env.PAYPAL_CLIENT_ID;
  const clientSecret = findCredential(creds, "secret-id", "secret_id", "secretId", "client-secret", "client_secret", "clientSecret") || process.env.PAYPAL_CLIENT_SECRET;
  const mode = resolved?.mode ?? (process.env.PAYPAL_MODE === "live" ? "live" : "test");

  if (!clientId || !clientSecret) {
    console.error("PayPal credentials missing. Available keys:", Object.keys(creds));
    throw new Error("PayPal credentials not configured");
  }

  const baseUrl = mode === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";

  return { clientId, clientSecret, baseUrl };
}

async function getAccessToken(config: { clientId: string; clientSecret: string; baseUrl: string }): Promise<string> {
  const auth = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");

  const res = await fetch(`${config.baseUrl}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || "Failed to get PayPal access token");
  return data.access_token;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json({ success: false, message: "Missing order ID" }, { status: 400 });
    }

    const config = await getPayPalConfig();
    const accessToken = await getAccessToken(config);

    const captureRes = await fetch(`${config.baseUrl}/v2/checkout/orders/${orderId}/capture`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    });

    const result = await captureRes.json();

    if (result.status === "COMPLETED") {
      const captures = result.purchase_units?.[0]?.payments?.captures;
      const transactionId = captures?.[0]?.id || result.id;
      const customId = result.purchase_units?.[0]?.custom_id || "";

      // Webhook + email are sent by the register PUT endpoint to avoid duplicates

      return NextResponse.json({
        success: true,
        status: result.status,
        orderId: result.id,
        transactionId,
        payer: result.payer,
      });
    }

    return NextResponse.json({
      success: false,
      message: `Payment not completed. Status: ${result.status}`,
      status: result.status,
    }, { status: 400 });
  } catch (err) {
    console.error("PayPal capture error:", err);
    const message = err instanceof Error ? err.message : "Failed to capture PayPal payment";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
