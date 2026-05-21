import { NextRequest, NextResponse } from "next/server";
import { after } from "next/server";
import { cmsGet, cmsPut, getRegistrationPrices, resolveGatewayCredentials } from "@/lib/cms";
import { sendAdminEmail, getTeamName } from "@/lib/email/send";
import { paymentReceivedTemplate } from "@/lib/email/templates";
import { webhookPaymentStatus, sendTeamsNotification } from "@/lib/webhook";
import { logFormError } from "@/lib/form-log";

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
      // PayPal v2 sometimes returns custom_id only on the capture, not on the
      // purchase_unit — check both, plus the order-level fallback.
      const customId =
        captures?.[0]?.custom_id ||
        result.purchase_units?.[0]?.custom_id ||
        result.purchase_units?.[0]?.reference_id ||
        "";

      console.log("PayPal capture COMPLETED — orderId:", result.id, "txnId:", transactionId);

      if (!customId) {
        console.error("PayPal capture: custom_id missing from capture response — CMS update/webhook/Teams will be skipped.");
      }

      // Trigger CMS update + webhook + email + Teams server-side using customId.
      // Doing this here (rather than relying on the success page) ensures the
      // cms_id webhook fires even if the session cookie is lost across the
      // external PayPal redirect chain.
      if (customId) {
        after(async () => {
          let doc: Record<string, unknown> = {};
          try {
            const fetched = await cmsGet<{ data?: Record<string, unknown> } | Record<string, unknown>>(
              `/form-submissions/doc/${customId}`,
            );
            doc = ((fetched as { data?: Record<string, unknown> })?.data ?? fetched) as Record<string, unknown>;
          } catch (err) {
            console.error("Failed to fetch form-submissions doc for PayPal capture:", err);
          }

          const logBase = {
            form_type: "payment_status",
            pc_id: String(doc.pc_id || ""),
            conference_id: String(doc.conference_id || ""),
            email: String(doc.email || ""),
          };

          try {
            await cmsPut(`/form-submissions/doc/${customId}`, {
              pay_status: "1",
              pay_type: "paypal",
              payment_gateway: "paypal",
              payment_status: "completed",
              transaction_id: transactionId,
            });
          } catch (err) {
            console.error("CMS doc update failed for PayPal capture:", err);
            logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "CMS_PUT_FAILED", request_payload: { id: customId, transactionId }, notes: "PayPal capture: form-submissions doc update failed" });
          }

          await Promise.allSettled([
            webhookPaymentStatus({
              pay_status: "1",
              pay_type: "Paypal",
              web_token: String(doc.register_id || customId),
              transaction_id: String(transactionId),
              email: String(doc.email || ""),
              name: String(doc.name || ""),
              amount: Number(doc.total_price) || "",
              currency: String(doc.currency || "USD"),
              pc_id: String(doc.pc_id || ""),
              conference_id: String(doc.conference_id || ""),
              register_id: String(doc.register_id || customId),
            }).catch((err) => {
              console.error("CMS webhook failed for PayPal capture:", err);
              logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "CMS_WEBHOOK_FAILED", request_payload: { id: customId, transactionId }, notes: "PayPal capture: cms_id webhook failed" });
            }),
            (async () => {
              try {
                const teamName = await getTeamName();
                const template = paymentReceivedTemplate({
                  gateway: "paypal",
                  transaction_id: String(transactionId),
                  amount: Number(doc.total_price) || undefined,
                  currency: String(doc.currency || "USD"),
                  name: String(doc.name || ""),
                  email: String(doc.email || ""),
                  registration_id: String(customId),
                }, teamName);
                await sendAdminEmail(template);
              } catch (err) {
                console.error("Email failed for PayPal capture:", err);
                logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "EMAIL_FAILED", request_payload: { id: customId, transactionId }, notes: "PayPal capture: payment received email failed" });
              }
            })(),
            sendTeamsNotification("Payment Received", {
              gateway: "paypal",
              status: "Successful",
              transaction_id: String(transactionId),
              register_id: String(doc.register_id || customId),
              name: String(doc.name || ""),
              email: String(doc.email || ""),
              amount: String(doc.total_price || ""),
              currency: String(doc.currency || "USD"),
            }).catch((err) => {
              console.error("Teams failed for PayPal capture:", err);
              logFormError({ ...logBase, action: "failed", error_message: String(err), error_code: "TEAMS_FAILED", request_payload: { id: customId, transactionId }, notes: "PayPal capture: Teams notification failed" });
            }),
          ]);
        });
      }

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
