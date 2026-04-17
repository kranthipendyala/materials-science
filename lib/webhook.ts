import { getRegistrationPrices, resolveWebhookConfig } from "@/lib/cms";

function b64(value: string | number | undefined | null): string {
  return Buffer.from(String(value ?? "")).toString("base64");
}

async function getConfig() {
  const data = await getRegistrationPrices();
  const options = data?.webhook_options ?? [];
  const config = resolveWebhookConfig(options);
  if (!config) throw new Error("No active webhook configuration found");
  return config;
}

async function postWebhook(url: string, payload: Record<string, string | number>) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(payload as Record<string, string>).toString(),
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

// ── Teams Adaptive Card Notification ──
const EXCLUDED_KEYS = ["captchcode", "edition_id", "created_dt", "type", "oldrecords", "file", "pdf_file", "pdf_mimetype"];

export async function sendTeamsNotification(
  formName: string,
  fields: Record<string, string | number>,
  attachment?: string,
) {
  const config = await getConfig();
  if (!config.teamsUrl) return;

  const facts: { title: string; value: string }[] = [];
  for (const [key, value] of Object.entries(fields)) {
    if (EXCLUDED_KEYS.includes(key.toLowerCase())) continue;
    const strVal = typeof value === "object" ? JSON.stringify(value) : String(value ?? "");
    if (strVal.trim() === "") continue;
    facts.push({
      title: key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      value: strVal,
    });
  }

  const cardBody: Record<string, unknown>[] = [
    {
      type: "TextBlock",
      text: formName,
      weight: "Bolder",
      size: "Medium",
      wrap: true,
    },
    {
      type: "FactSet",
      facts,
    },
    {
      type: "TextBlock",
      text: `Submitted on: ${new Date().toISOString().replace("T", " ").slice(0, 19)}`,
      spacing: "Medium",
      isSubtle: true,
      wrap: true,
    },
  ];

  if (attachment) {
    cardBody.push({
      type: "TextBlock",
      text: `**Attachment:** [View File](${attachment})`,
      wrap: true,
      spacing: "Medium",
    });
  }

  const card = {
    type: "message",
    attachments: [
      {
        contentType: "application/vnd.microsoft.card.adaptive",
        content: {
          $schema: "http://adaptivecards.io/schemas/adaptive-card.json",
          type: "AdaptiveCard",
          version: "1.2",
          body: cardBody,
        },
      },
    ],
  };

  console.log("Teams webhook URL:", config.teamsUrl);
  console.log("Teams card payload:", JSON.stringify(card, null, 2));

  const res = await fetch(config.teamsUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(card),
  });

  const responseText = await res.text();
  console.log("Teams webhook response:", res.status, responseText);

  if (!res.ok) {
    console.error("Teams webhook failed:", res.status, responseText);
  }
}

// ── Abstract ──
export async function webhookAbstract(fields: Record<string, string>) {
  const config = await getConfig();
  const post: Record<string, string> = {
    cid: b64(config.cmsId),
    abstract_title: b64(fields.abstract_title || fields.session || ""),
    title: b64(fields.title || ""),
    fname: b64(fields.name || ""),
    lname: b64(""),
    country: b64(fields.country || ""),
    email: b64(fields.email || ""),
    altemail: b64(fields.alt_email || ""),
    phone: b64(fields.phone || ""),
    abstract_category: b64(fields.interested_in || fields.intrested || ""),
    track: b64(fields.message || ""),
    postal_details: b64(""),
    abstract_attachment_url: b64(fields.pdf_download_url || ""),
    additional_info: b64(JSON.stringify({})),
  };
  return postWebhook(config.cmsApi, post);
}

// ── Brochure / Contact / Sponsor ──
const FORM_LABELS: Record<string, string> = {
  brochure: "Brochure has been downloaded",
  contact: "Contact Form Enquiry",
  sponsor: "Sponsorship Prospectus Downloaded",
};

export async function webhookGenericForm(
  formType: "brochure" | "contact" | "sponsor",
  fields: Record<string, string>,
) {
  const config = await getConfig();

  const websiteFormMap: Record<string, string> = {
    brochure: "brochure_download",
    contact: "contact_query",
    sponsor: "sponsors_exhibitor",
  };

  const post: Record<string, string> = {
    cid: b64(config.cmsId),
    website_form: b64(websiteFormMap[formType]),
    first_name: b64(fields.name || ""),
    last_name: b64(""),
    email: b64(fields.email || ""),
    message: b64(fields.message || ""),
    country: b64(fields.country || ""),
    phone: b64(fields.phone || ""),
    additional_info: b64(JSON.stringify({})),
  };

  if (formType === "sponsor") {
    post.affiliation = b64(fields.institution || "");
  }

  return postWebhook(config.cmsApi, post);
}

// ── Register ──
export async function webhookRegister(fields: Record<string, string | number>) {
  const config = await getConfig();

  const participants = Number(fields.participants) || 1;
  const accompanying = Number(fields.accompanying_count || fields.accompanying) || 0;
  const accompanyingPriceEach = Number(fields.accompanying_price_each || fields.accompanying_price) || 0;
  const totalAccompanyingFee = accompanyingPriceEach * accompanying;
  const occupancyPrice = Number(fields.occupancy_price || fields.accommodation_price) || 0;
  const nights = Number(fields.nights) || 0;
  const accommodationTotalFee = occupancyPrice * (nights || 1);

  const post: Record<string, string | number> = {
    cid: b64(config.cmsId),
    or: 1,
    title: b64(fields.title || ""),
    fname: b64(fields.name || ""),
    lname: b64(""),
    country: b64(fields.country || ""),
    email: b64(fields.email || ""),
    altemail: b64(fields.alt_email || ""),
    phone: b64(fields.phone || ""),
    whatsapp_number: b64(fields.whatsapp || ""),
    institution: b64(fields.institution || ""),
    no_of_participants: b64(participants),
    no_of_accompanying: b64(accompanying),
    amount: b64(fields.total_price || 0),
    registration_type: b64(fields.participation_type || fields.registration_type || ""),
    registration_fee_per_participant: b64(fields.registration_fee_per_participant || ""),
    accompanying_fee: b64(totalAccompanyingFee),
    accommodation_occupancy_type: b64(fields.occupancy || fields.accommodation_label || ""),
    accommodation_fee_per_night: b64(occupancyPrice),
    check_in_date: b64(fields.checkin_date || ""),
    check_out_date: b64(fields.checkout_date || ""),
    number_of_nights: b64(nights),
    accommodation_fee: b64(nights > 0 ? accommodationTotalFee : 0),
    additional_info: b64(JSON.stringify({})),
  };

  if (fields.web_token) {
    post.web_token = b64(fields.web_token);
  }

  return postWebhook(config.cmsApi, post);
}

// ── Payment Status ──
export async function webhookPaymentStatus(fields: {
  pay_status: string;
  pay_type: string;
  web_token: string;
  transaction_id: string;
}) {
  const config = await getConfig();
  const post: Record<string, string | number> = {
    cid: b64(config.cmsId),
    or_payment: 1,
    paymentstatus: b64(fields.pay_status),
    payment_method: b64(fields.pay_type),
    web_token: b64(fields.web_token),
    transaction_id: b64(fields.transaction_id),
    additional_info: b64(JSON.stringify({})),
  };
  return postWebhook(config.cmsApi, post);
}

// ── Subscribe ──
export async function webhookSubscribe(fields: Record<string, string>) {
  const config = await getConfig();
  const post: Record<string, string> = {
    cid: b64(config.cmsId),
    website_form: b64("subscribe"),
    first_name: b64(""),
    last_name: b64(""),
    email: b64(fields.email || ""),
    additional_info: b64(JSON.stringify({})),
  };
  return postWebhook(config.cmsApi, post);
}

// ── Signup for Updates ──
export async function webhookSignup(fields: Record<string, string>) {
  const config = await getConfig();
  const post: Record<string, string> = {
    cid: b64(config.cmsId),
    website_form: b64("subscribe"),
    first_name: b64(fields.first_name || ""),
    last_name: b64(fields.last_name || ""),
    email: b64(fields.email || fields.sign_email || ""),
    additional_info: b64(JSON.stringify({})),
  };
  return postWebhook(config.cmsApi, post);
}

// ── Teams notification label maps ──
export const TEAMS_LABELS: Record<string, string> = {
  brochure: "Brochure has been downloaded",
  contact: "Contact Form Enquiry",
  enquiry: "Contact Form Enquiry",
  getintouch: "Contact Form Enquiry",
  sponsor: "Sponsorship Prospectus Downloaded",
  abstract: "Abstract Submission",
  register: "New Registration",
  subscriber: "New Subscriber",
  signup_for_updates: "Sign Up for Updates",
};
