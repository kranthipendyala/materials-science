import { NextRequest, NextResponse } from "next/server";
import { getConfShortName, getRegistrationPrices, resolveGatewayCredentials } from "@/lib/cms";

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
  console.log("PayPal resolved mode:", resolved?.mode, "credential keys:", Object.keys(creds));
  const clientId = findCredential(creds, "client-id", "client_id", "clientId") || process.env.PAYPAL_CLIENT_ID;
  const clientSecret = findCredential(creds, "secret-id", "secret_id", "secretId", "client-secret", "client_secret", "clientSecret") || process.env.PAYPAL_CLIENT_SECRET;
  const mode = resolved?.mode ?? (process.env.PAYPAL_MODE === "live" ? "live" : "test");

  console.log("PayPal mode:", mode, "clientId starts:", clientId?.slice(0, 10), "secretId starts:", clientSecret?.slice(0, 6));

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
    const { amount, currency, registrationId, registrationType } = body;

    if (!amount || amount <= 0) {
      return NextResponse.json({ success: false, message: "Invalid amount" }, { status: 400 });
    }

    if (!registrationId) {
      return NextResponse.json({ success: false, message: "Missing registration ID" }, { status: 400 });
    }

    const config = await getPayPalConfig();
    const origin = req.headers.get("origin") || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const accessToken = await getAccessToken(config);

    const shortName = await getConfShortName();
    const description = registrationType
      ? `${shortName} - ${registrationType}`
      : shortName;

    const orderRes = await fetch(`${config.baseUrl}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            amount: {
              currency_code: currency || "USD",
              value: Number(amount).toFixed(2),
            },
            description,
            custom_id: registrationId,
          },
        ],
        application_context: {
          return_url: `${origin}/register/payment/paypal-return`,
          cancel_url: `${origin}/register/payment?cancelled=true`,
          brand_name: "Magnus Group Conference",
          user_action: "PAY_NOW",
        },
      }),
    });

    const result = await orderRes.json();

    if (!orderRes.ok) {
      console.error("PayPal create order error:", result);
      const msg = result.details?.[0]?.description || result.message || "Failed to create PayPal order";
      return NextResponse.json({ success: false, message: msg }, { status: 400 });
    }

    const approvalLink = result.links?.find((l: { rel: string; href: string }) => l.rel === "approve")?.href;

    return NextResponse.json({
      success: true,
      orderId: result.id,
      approvalUrl: approvalLink || null,
    });
  } catch (err) {
    console.error("PayPal create order error:", err);
    const message = err instanceof Error ? err.message : "Failed to create PayPal order";
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
