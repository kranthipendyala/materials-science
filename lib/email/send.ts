import { getRegistrationPrices, resolveEmailConfig, getConferenceData, cmsGet, type RegistrationPricesData } from "@/lib/cms";
import contactDetailsFallback from "@/data/contact_details.json";

async function getAdminEmail(): Promise<string> {
  const conf = await getConferenceData().catch(() => null);
  return conf?.contact_information?.general_queries?.email || contactDetailsFallback.general_queries.email;
}

interface SendEmailParams {
  to?: string;
  subject: string;
  html: string;
}

async function getEmailConfig() {
  const raw = (process.env.CMS_CONFERENCE_ID || 'pc_1').trim();
  // API expects "pc_<digits>" — accept bare digits too
  const confId = /^pc_/i.test(raw) ? raw : `pc_${raw.replace(/^pc_/i, '')}`;
  let data: RegistrationPricesData | null = null;
  try {
    // Bypass the silent-failure wrapper so we surface the actual cause on Vercel
    data = await cmsGet<RegistrationPricesData>(`/registration-prices/${confId}`);
  } catch (e) {
    throw new Error(`CMS fetch failed (${process.env.CMS_API_BASE_URL}/registration-prices/${confId}): ${e instanceof Error ? e.message : String(e)}`);
  }
  if (!data) {
    // Fall back to silent helper for compatibility
    data = await getRegistrationPrices();
  }
  if (!data) {
    throw new Error(`CMS returned no data from ${process.env.CMS_API_BASE_URL || 'no URL set'}`);
  }
  const configs = data?.email_configs ?? [];
  if (configs.length === 0) {
    throw new Error(`CMS returned 0 email_configs for ${process.env.CMS_CONFERENCE_ID || 'no conference id'}`);
  }
  const active = configs.filter((c) => c.status === 1);
  if (active.length === 0) {
    throw new Error(`CMS has ${configs.length} email_configs but none are active (status=1)`);
  }

  // Prefer Brevo over SendGrid
  const brevo = active.find((c) => /brevo|sendinblue/i.test(c.provider_name));
  const resolved = brevo || resolveEmailConfig(configs);

  if (!resolved) {
    throw new Error("No active email configuration resolvable");
  }

  const creds = resolved.credentials;
  return {
    provider: resolved.provider_name?.toLowerCase() ?? "",
    apiKey: creds.api_key,
    fromEmail: creds.from_email || creds.smtp_from_email || "",
    fromName: creds.from_name || creds.smtp_from_name || "",
  };
}

/** Retry fetch up to 3 times on socket/network errors (common on Vercel serverless) */
async function fetchWithRetry(url: string, init: RequestInit, retries = 3): Promise<Response> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fetch(url, { ...init, cache: "no-store" });
    } catch (err) {
      const isSocketError = err instanceof TypeError && (
        String(err.cause).includes("UND_ERR_SOCKET") ||
        String(err.message).includes("fetch failed")
      );
      if (!isSocketError || attempt === retries) throw err;
      // Brief pause before retry
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  throw new Error("fetchWithRetry: unreachable");
}

async function sendViaBrevo(
  apiKey: string,
  from: { email: string; name: string },
  to: string,
  subject: string,
  html: string,
): Promise<void> {
  const res = await fetchWithRetry("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { email: from.email, name: from.name },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Brevo API error ${res.status}: ${body}`);
  }
}

async function sendViaSendGrid(
  apiKey: string,
  from: { email: string; name: string },
  to: string,
  subject: string,
  html: string,
): Promise<void> {
  const res = await fetchWithRetry("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: from.email, name: from.name },
      subject,
      content: [{ type: "text/html", value: html }],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`SendGrid API error ${res.status}: ${body}`);
  }
}

export async function sendAdminEmail(params: SendEmailParams): Promise<void> {
  const config = await getEmailConfig();
  const from = { email: config.fromEmail, name: config.fromName };
  const to = params.to || await getAdminEmail();

  if (config.provider.includes("brevo") || config.provider.includes("sendinblue")) {
    await sendViaBrevo(config.apiKey, from, to, params.subject, params.html);
  } else {
    await sendViaSendGrid(config.apiKey, from, to, params.subject, params.html);
  }
}

export async function getTeamName(): Promise<string> {
  const data = await getRegistrationPrices();
  return data?.conference_shortname || data?.conference_fullname || "Magnus Group";
}
