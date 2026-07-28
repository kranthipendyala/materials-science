import { getConfDisplayShortName, getRegistrationPrices, resolveWebhookConfig } from "@/lib/cms";

function b64(value: string | number | undefined | null): string {
  return Buffer.from(String(value ?? "")).toString("base64");
}

/** Format an ISO date (YYYY-MM-DD) as "Weekday DD-MM-YYYY" (e.g. "Monday 22-06-2026"). */
function formatLongDate(dateStr: string): string {
  if (!dateStr) return "";
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return dateStr;
  const [, year, month, day] = m;
  const d = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const weekday = d.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
  return `${weekday} ${day}-${month}-${year}`;
}

/** Format an ISO date (YYYY-MM-DD) using PHP's "F dS Y" format (e.g. "June 22nd 2026"). */
function formatPhpDate(dateStr: string): string {
  if (!dateStr) return "";
  const m = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return dateStr;
  const [, year, month, day] = m;
  const months = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  const monthName = months[Number(month) - 1] || "";
  const dayNum = Number(day);
  const v = dayNum % 100;
  const suffixes = ["th", "st", "nd", "rd"];
  const ordinal = suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0];
  return `${monthName} ${day}${ordinal} ${year}`;
}

async function getConfig() {
  const data = await getRegistrationPrices();
  const options = data?.webhook_options ?? [];
  const config = resolveWebhookConfig(options);
  if (!config) throw new Error("No active webhook configuration found");
  return config;
}

async function postWebhook(url: string, payload: Record<string, string | number>) {
  const body = new URLSearchParams(payload as Record<string, string>).toString();
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const text = await res.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = { raw: text };
  }
  if (!res.ok) {
    console.error("CMS webhook failed:", res.status, text.slice(0, 500));
  } else if (parsed && typeof parsed === "object" && (parsed as { result?: string }).result === "failure") {
    console.error("CMS webhook returned failure:", (parsed as { message?: string }).message);
  }
  return parsed;
}

// ── Teams Adaptive Card Notification ──
const EXCLUDED_KEYS = ["captchcode", "edition_id", "created_dt", "type", "oldrecords", "file", "pdf_file", "pdf_mimetype", "pc_id", "conference_id"];

/**
 * Build the Adaptive Card and post it to the given webhook URLs. Callers pick
 * the channels — see the two exported wrappers below.
 */
async function postTeamsCard(
  targets: string[],
  formName: string,
  fields: Record<string, string | number>,
  attachment?: string,
) {
  if (targets.length === 0) return;

  // Header identifies the conference by its display short name (e.g.
  // "Nursing-2027") rather than opaque pc_id / conference_id numbers.
  const confName = await getConfDisplayShortName().catch(() => "Conference");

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

  const submittedOn = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const cardBody: Record<string, unknown>[] = [
    {
      type: "TextBlock",
      text: `${confName} | ${formName} | ${submittedOn}`,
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

  const body = JSON.stringify(card);
  await Promise.all(
    targets.map(async (url) => {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      if (!res.ok) {
        const responseText = await res.text();
        if ([401, 403, 404, 410].includes(res.status)) {
          console.error(
            `Teams notification skipped — webhook URL rejected (${res.status}). ` +
              "The Teams incoming webhook has likely expired or been revoked; " +
              "regenerate it in Teams and update teams_id/global_teams_id in the CMS webhook_options.",
          );
        } else {
          console.error("Teams webhook failed:", res.status, responseText);
        }
      }
    }),
  );
}

/**
 * Normal form notification: the conference channel (teams_id) AND the shared
 * cross-conference channel (global_teams_id). Either may be unset.
 */
export async function sendTeamsNotification(
  formName: string,
  fields: Record<string, string | number>,
  attachment?: string,
) {
  const config = await getConfig();
  const targets = [config.teamsUrl, config.globalTeamsUrl].filter(
    (url): url is string => Boolean(url),
  );
  await postTeamsCard(targets, formName, fields, attachment);
}

/**
 * Fallback alert: the shared cross-conference channel ONLY. Raised when a
 * submission had to fall off apicdbms to the CMS or the dead-letter store —
 * i.e. when the primary Form API is down. Deliberately not sent to the
 * conference channel, which should carry submissions rather than plumbing.
 */
export async function sendGlobalTeamsNotification(
  formName: string,
  fields: Record<string, string | number>,
  attachment?: string,
) {
  const config = await getConfig();
  if (!config.globalTeamsUrl) return;
  await postTeamsCard([config.globalTeamsUrl], formName, fields, attachment);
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
  formType: "brochure" | "contact" | "getintouch" | "sponsor",
  fields: Record<string, string>,
) {
  const config = await getConfig();

  // `website_form` is a FIXED protocol enum — the CMS webhook accepts only
  // these four values. Verified against the legacy PHP reference
  // implementation (nursingresearch application/models/DBF.php, every line
  // marked "keep this unchanged"), which posts to api.magnusgroup.biz.
  //
  // There is deliberately NO get-in-touch value: the legacy site had no
  // separate Get In Touch webhook, so that form has always ridden on
  // `contact_query`. Sending anything outside this set makes the receiver
  // fall through to the contact bucket anyway, so an invented value buys
  // nothing and only hides the fact that the category does not exist yet.
  // Separating it requires adding a bucket on the receiver first.
  const websiteFormMap: Record<string, string> = {
    brochure: "brochure_download",
    contact: "contact_query",
    getintouch: "contact_query",
    sponsor: "sponsors_exhibitor",
  };

  // `additional_info` is a free-form JSON blob the protocol already carries
  // through untouched, so it is the one place a Get In Touch submission can be
  // told apart from a real contact enquiry without a receiver change.
  const additionalInfo: Record<string, string> =
    formType === "getintouch" ? { source_form: "Get In Touch" } : {};

  const post: Record<string, string> = {
    cid: b64(config.cmsId),
    website_form: b64(websiteFormMap[formType]),
    first_name: b64(fields.name || ""),
    last_name: b64(""),
    email: b64(fields.email || ""),
    message: b64(fields.message || ""),
    country: b64(fields.country || ""),
    phone: b64(fields.phone || ""),
    additional_info: b64(JSON.stringify(additionalInfo)),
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
  const occupancyLabel = String(fields.occupancy || fields.accommodation_label || "");
  const registrationTypeLabel = String(fields.participation_type || fields.registration_type || "");
  const regFeePerParticipant = Number(fields.registration_fee_per_participant) || 0;
  const discPercReg = Number(fields.discount_perc_register) || 0;
  const discRegAmt = Number(fields.discount_register_amount) || 0;
  const discPercAccom = Number(fields.discount_perc_accom) || 0;
  const discAccomAmt = Number(fields.discount_accom_amount) || 0;

  // Always send web_token (using register_id when no explicit token is set) so
  // the CMS stores it on the registration record. The payment-status webhook
  // later sends the same value to identify which record to mark as paid.
  const webToken = String(fields.web_token || fields.register_id || "");

  // CMS reads addon details from JSON-encoded additional_info (matches legacy
  // PHP webhook). Keys here drive the rows shown in the admin registration email.
  const addonInfo: Record<string, string | number> = {};
  if (registrationTypeLabel) addonInfo["Registration Type"] = registrationTypeLabel;
  if (regFeePerParticipant > 0) addonInfo["Registration Price"] = `$${regFeePerParticipant.toFixed(2)}`;
  addonInfo["Participants"] = participants;
  if (occupancyLabel && nights > 0) {
    addonInfo["Room Occupancy"] = occupancyLabel;
    addonInfo["Accommodation Price"] = `$${occupancyPrice.toFixed(2)}`;
    addonInfo["Total No. Nights"] = nights;
    addonInfo["Total Accommodation Price"] = `$${accommodationTotalFee.toFixed(2)}`;
    if (fields.checkin_date) addonInfo["Check-in Date"] = formatLongDate(String(fields.checkin_date));
    if (fields.checkout_date) addonInfo["Check-out Date"] = formatLongDate(String(fields.checkout_date));
    // Legacy PHP-payload keys (kept alongside the new keys above so the CMS
    // can read either set without breaking).
    addonInfo["Occupancy Type"] = occupancyLabel;
    addonInfo["Occupancy Price"] = `${occupancyPrice} USD`;
    addonInfo["No of nights"] = nights;
    if (fields.checkin_date) addonInfo["Check in date"] = formatPhpDate(String(fields.checkin_date));
    if (fields.checkout_date) addonInfo["Check out date"] = formatPhpDate(String(fields.checkout_date));
  }
  if (accompanying > 0) {
    addonInfo["No of Accompany"] = accompanying;
    addonInfo["Accompanying Price"] = `$${accompanyingPriceEach.toFixed(2)}`;
  }
  if (discPercReg > 0 || discRegAmt > 0) {
    addonInfo[`Discount on Registration Price (${discPercReg}%)`] = `-$${discRegAmt.toFixed(2)}`;
  }
  if (discPercAccom > 0 || discAccomAmt > 0) {
    addonInfo[`Discount on Accommodation Price (${discPercAccom}%)`] = `-$${discAccomAmt.toFixed(2)}`;
  }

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
    registration_type: b64(registrationTypeLabel),
    registration_fee_per_participant: b64(regFeePerParticipant),
    accompanying_fee: b64(totalAccompanyingFee),
    accommodation_occupancy_type: b64(occupancyLabel),
    accommodation_fee_per_night: b64(occupancyPrice),
    check_in_date: b64(fields.checkin_date || ""),
    check_out_date: b64(fields.checkout_date || ""),
    number_of_nights: b64(nights),
    accommodation_fee: b64(nights > 0 ? accommodationTotalFee : 0),
    web_token: b64(webToken),
    additional_info: b64(JSON.stringify(addonInfo)),
  };

  return postWebhook(config.cmsApi, post);
}

// ── Payment Status ──
// CMS reads $postdata['paymentstatus'] / ['payment_method'] / ['web_token'] /
// ['transaction_id'] as base64-encoded strings and base64_decodes them.
export async function webhookPaymentStatus(fields: {
  pay_status: string;
  pay_type: string;
  web_token: string;
  transaction_id: string;
  email?: string;
  name?: string;
  amount?: string | number;
  currency?: string;
  pc_id?: string | number;
  conference_id?: string | number;
  register_id?: string;
}) {
  const config = await getConfig();

  const addonInfo: Record<string, string | number> = {};
  if (fields.name) addonInfo["Name"] = fields.name;
  if (fields.email) addonInfo["Email"] = fields.email;
  if (fields.amount) addonInfo["Amount"] = `${fields.amount} ${fields.currency || "USD"}`;
  if (fields.transaction_id) addonInfo["Transaction Id"] = fields.transaction_id;
  if (fields.pay_type) addonInfo["Payment Method"] = fields.pay_type;
  addonInfo["Paid On"] = new Date().toISOString().replace("T", " ").slice(0, 19);

  const post: Record<string, string | number> = {
    cid: b64(config.cmsId),
    or_payment: 1,
    paymentstatus: b64(fields.pay_status),
    payment_method: b64(fields.pay_type),
    web_token: b64(fields.web_token),
    transaction_id: b64(fields.transaction_id),
    pc_id: b64(String(fields.pc_id ?? "")),
    conference_id: b64(String(fields.conference_id ?? "")),
    register_id: b64(fields.register_id || fields.web_token),
    email: b64(fields.email || ""),
    additional_info: b64(JSON.stringify(addonInfo)),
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
  getintouch: "Get In Touch Enquiry",
  sponsor: "Sponsorship Prospectus Downloaded",
  abstract: "Abstract Submission",
  register: "New Registration",
  subscriber: "New Subscriber",
  signup_for_updates: "Sign Up for Updates",
};
