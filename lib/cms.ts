import { BASE_PATH } from "./basePath";

const CMS_BASE = process.env.CMS_API_BASE_URL || "http://localhost:5000/api";
const CMS_USER = process.env.CMS_API_USERNAME || "";
const CMS_PASS = process.env.CMS_API_PASSWORD || "";
const _CMS_CONF_RAW = (process.env.CMS_CONFERENCE_ID || "pc_1").trim();
// Normalize: API expects "pc_<digits>" — accept bare digits too
const CMS_CONF = /^pc_/i.test(_CMS_CONF_RAW) ? _CMS_CONF_RAW : `pc_${_CMS_CONF_RAW.replace(/^pc_/i, "")}`;
/** Numeric conference ID (strip "pc_" prefix) — used for endpoints like /past-events/1 */
const CMS_CONF_ID = CMS_CONF.replace(/^pc_/, "");

// --- Token cache (in-memory, survives across requests in the same process) ---
let cachedToken: string | null = null;
let tokenExpiresAt = 0;

async function getToken(): Promise<string> {
  // Reuse token if still valid (with 60s buffer)
  if (cachedToken && Date.now() < tokenExpiresAt - 60_000) {
    return cachedToken;
  }

  // POST not subject to Next.js's GET-fetch cache. `cache: "no-store"` was
  // previously here but it doubles as a "this route is dynamic" hint for
  // Next.js static-analysis, opting every CMS-backed page out of ISR. Drop it
  // — POSTs aren't cached and getToken() result is held in `cachedToken`.
  const res = await fetch(`${CMS_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: CMS_USER, password: CMS_PASS }),
  });

  if (!res.ok) {
    throw new Error(`CMS login failed: ${res.status}`);
  }

  const body = await res.json();
  if (!body.success || !body.token) {
    throw new Error("CMS login failed: no token returned");
  }

  cachedToken = body.token;

  // Parse JWT exp claim to know when it expires
  try {
    const payload = JSON.parse(atob(body.token.split(".")[1]));
    tokenExpiresAt = payload.exp * 1000;
  } catch {
    // Fallback: assume 1 year
    tokenExpiresAt = Date.now() + 365 * 24 * 60 * 60 * 1000;
  }

  return cachedToken!;
}

// Default ISR window for CMS data. Set CMS_REVALIDATE in env to override per
// environment (e.g. "0" to force always-fresh while debugging, or "10" for
// near-instant CMS edits at the cost of more origin hits).
const CMS_REVALIDATE = Number(process.env.CMS_REVALIDATE ?? "60");

/**
 * Error carrying the upstream CMS HTTP status. Lets callers distinguish an
 * expected 404 (slug doesn't exist → render notFound() silently) from a genuine
 * failure (5xx / network) that should still be logged.
 */
export class CmsError extends Error {
  constructor(public readonly status: number, url: string) {
    super(`CMS API error: ${status} for ${url}`);
    this.name = "CmsError";
  }
}

async function cmsFetch<T>(endpoint: string, opts?: { public?: boolean }): Promise<T> {
  // Public reads hit the wrapper's token-free /api/public/* surface (no
  // Authorization header) so Vercel's shared edge can cache them and bot/crawler
  // traffic stops hitting Elasticsearch. Only speaker/session reads are mounted
  // there; everything else stays on the authed path.
  const isPublic = opts?.public === true;
  const url = isPublic ? `${CMS_BASE}/public${endpoint}` : `${CMS_BASE}${endpoint}`;
  const res = await fetch(url, {
    headers: isPublic ? {} : { Authorization: `Bearer ${await getToken()}` },
    // ISR-style caching: Vercel/Next caches the CMS response for
    // CMS_REVALIDATE seconds, then revalidates in background. Lets the page
    // shell be served from the edge with ~50ms TTFB instead of waiting on
    // a serial chain of CMS fetches per request.
    next: { revalidate: CMS_REVALIDATE },
  });

  if (!res.ok) {
    throw new CmsError(res.status, url);
  }

  const body = await res.json();
  return body.data ?? body;
}

export async function cmsGet<T>(endpoint: string): Promise<T> {
  return cmsFetch<T>(endpoint);
}

export async function cmsPost<T>(endpoint: string, data: unknown): Promise<T> {
  const token = await getToken();
  const url = `${CMS_BASE}${endpoint}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || `CMS API error: ${res.status} for ${url}`);
  }

  return res.json();
}

export async function cmsPut<T>(endpoint: string, data: unknown): Promise<T> {
  const token = await getToken();
  const url = `${CMS_BASE}${endpoint}`;
  const res = await fetch(url, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || `CMS API error: ${res.status} for ${url}`);
  }

  return res.json();
}

export async function cmsDelete<T>(endpoint: string): Promise<T> {
  const token = await getToken();
  const url = `${CMS_BASE}${endpoint}`;
  const res = await fetch(url, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || `CMS API error: ${res.status} for ${url}`);
  }

  return res.json();
}

export async function cmsPostFormData<T>(endpoint: string, formData: FormData): Promise<T> {
  const token = await getToken();
  const url = `${CMS_BASE}${endpoint}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.message || `CMS API error: ${res.status} for ${url}`);
  }

  return res.json();
}

// --- Types ---

export interface MenuItem {
  id: number;
  name: string;
  url: string;
  children?: MenuItem[];
}

export interface MenuData {
  id: string;
  conference_fullname: string;
  conference_shortname: string;
  base_link: string;
  latest_conf_year: string;
  menu_items: MenuItem[];
  footer_items: MenuItem[];
  active_items: MenuItem[];
}

// --- Helpers ---

/**
 * Convert an absolute CMS URL to a relative path.
 * e.g. "https://dermatology-conferences.com/speakers/2026" → "/speakers/2026"
 */
export function toRelativePath(absoluteUrl: string, baseLink: string): string {
  if (!absoluteUrl) return "#";
  try {
    const url = new URL(absoluteUrl);
    const base = new URL(baseLink);
    if (url.origin === base.origin) {
      // Strip the app's basePath if the CMS URL already includes it (this
      // conference lives at /materials-science). next/<Link> re-adds basePath,
      // so leaving it here doubles it (/materials-science/materials-science/...).
      // Segment-boundary guard so we don't clip an unrelated path that merely
      // starts with the same text.
      let path = url.pathname;
      if (BASE_PATH && (path === BASE_PATH || path.startsWith(BASE_PATH + "/"))) {
        path = path.slice(BASE_PATH.length) || "/";
      }
      return path + url.search + url.hash || "/";
    }
  } catch {
    // not a valid URL, return as-is
  }
  return absoluteUrl;
}

/**
 * Convert a CMS menu URL to a local Next.js route.
 * Routes mirror the CMS URL structure 1:1 (about/*, information/*, program/*, [year] variants).
 */
export function toLocalRoute(absoluteUrl: string, baseLink: string): string {
  const relative = toRelativePath(absoluteUrl, baseLink).replace(/\/$/, '') || '/';
  return relative || '#';
}

export interface NavItem {
  id: number;
  label: string;
  href: string;
  children?: { id: number; label: string; href: string }[];
}

/**
 * Convert CMS menu_items to NavItem array for the Header component.
 */
export function toNavItems(menuItems: MenuItem[], baseLink: string): NavItem[] {
  return menuItems.map(item => ({
    id: item.id,
    label: item.name,
    href: toLocalRoute(item.url, baseLink),
    children: item.children?.map(child => ({
      id: child.id,
      label: child.name,
      href: toLocalRoute(child.url, baseLink),
    })),
  }));
}

/**
 * Rewrite known broken year-aware routes (e.g. `/speakers/editions`,
 * `/scientific-committee/editions`) to the latest edition year. The CMS
 * occasionally emits the literal `editions` placeholder instead of a year,
 * which 404s; we substitute the latest `conf_year` defensively.
 */
export function rewriteNavItems(items: NavItem[], latestYear: string | undefined): NavItem[] {
  if (!latestYear) return items;
  const fixHref = (href: string): string =>
    href.replace(/^(\/(?:speakers|scientific-committee))\/editions(\/?$)/, `$1/${latestYear}$2`);
  return items.map(item => ({
    ...item,
    href: fixHref(item.href),
    children: item.children?.map(child => ({ ...child, href: fixHref(child.href) })),
  }));
}

/**
 * Return the .webp sibling URL for an S3 jpg/png, or null if the input
 * isn't an S3 image we generated WebPs for. WebPs were produced by
 * scripts/s3-generate-webp.mjs at the same S3 key with .webp extension.
 *
 * Examples:
 *   .../authors/foo.jpg   -> .../authors/foo.webp
 *   .../banner/x.PNG?v=1  -> .../banner/x.webp?v=1
 *   /images/local.png     -> null   (not on S3)
 */
export function toWebPSiblingUrl(_url: string | undefined | null): string | null {
  // WebP siblings temporarily bypassed — serve original jpg/png from S3 directly.
  // To restore, revert this function to the implementation in git history.
  return null;
}

/**
 * Replace cloud.magnusgroup.online with S3 URL.
 */
export function toS3Url(url: string): string {
  return url.replace("https://cloud.magnusgroup.online/", "https://magnus-group.s3.amazonaws.com/");
}

/**
 * Normalise speaker photo URLs to S3.
 * If the URL is empty, returns the placeholder.
 */
export function toSpeakerPhoto(url: string | undefined | null): string {
  if (!url) return `${BASE_PATH}/images/placeholder-speaker.jpg`;
  return toS3Url(url);
}

/**
 * Check if a URL points to a static file (PDF, etc.) rather than a page route.
 */
export function isFileUrl(path: string): boolean {
  return /\.\w{2,5}$/.test(path);
}

export function extractYouTubeId(url: string): string {
  if (!url) return "";
  const match = url.match(/(?:youtu\.be\/|[?&]v=)([^&\s]+)/);
  return match ? match[1] : url;
}

// --- Conference Types ---

export interface ConferenceVenue {
  name: string;
  street_address: string;
  city_postal_code: string;
  address_locality: string;
  address_region: string;
  telephone: string;
  hotel_url: string;
  embed_map_tag?: string;
}

export interface PageMetaEntry {
  meta_title?: string;
  meta_keywords?: string;
  meta_description?: string;
}

export interface ConferenceEdition {
  conference_id: number;
  conference_short_name: string;
  is_latest: boolean;
  prefix_title?: string;
  main_title?: string;
  short_name_display?: string;
  conference_theme?: string;
  conference_venue?: string;
  edition_label?: string;
  conf_year?: string;
  start_dt?: string;
  end_dt?: string;
  start_date_iso?: string;
  end_date_iso?: string;
  event_mode?: string;
  continent?: string;
  country_name?: string;
  city_name?: string;
  venue?: ConferenceVenue;
  brochure_file?: string;
  event_banner_image?: string;
  sentence_description?: string;
  about_us?: string;
  page_url?: string;
  status?: number;
  meta_title?: string;
  meta_keywords?: string;
  meta_description?: string;
  page_meta?: {
    Speakers?: PageMetaEntry;
    Committee?: PageMetaEntry;
    Program?: PageMetaEntry;
  };
}

export interface CommonLink {
  link_id: number;
  title: string;
  page_url: string;
  sub_title: string;
  slink: string;
  target?: string;
  status: number;
  home_display: number;
  priority: number;
}

export interface ScheduleItem {
  schedule_id: number;
  event_time: string;
  event_session: string;
  descr: string;
  priority: number;
  status: number;
}

export interface SocialIcon {
  icon_id: number;
  title: string;
  icon: string;
  page_url: string;
  slink: string;
  status: number;
  footer_active: number;
  sidebar_active: number;
  priority: number;
}

export interface LiveChat {
  chat_id: number;
  provider: string;
  label: string;
  /** Raw embed HTML (script tags) supplied by the chat provider. */
  embed_code: string;
  slink: string;
}

/** One entry of the homepage `ads[]` feed (media partners, promo tiles, etc.). */
export interface Ad {
  ad_id: number;
  cat_id: number;
  cat_name: string;      // category label, e.g. "Media Partners"
  title: string;
  image: string;
  link_url: string;
  page_url: string;
  priority: number;
  home_display: number;
  status: number;
}

/** One entry of the primary conference `pdfs[]` feed (sample files, brochures, etc.). */
export interface Pdf {
  pdf_id: number;
  title: string;
  pdf_file: string;      // absolute (S3) URL of the uploaded file
  page_url: string;      // slug, e.g. "abstract-submission-sample"
  standard: number;      // 1 = standard/canonical file for its slug
  status: number;
}

export interface ConferenceData {
  id: string;
  pc_id: number;
  fullname: string;
  shortname: string;
  conference_email: string;
  url_link: string;
  contact_phone: string;
  whatsapp_number: string;
  web_banner: string;
  web_logo: string;
  footer_logo: string;
  meta_banner: string;
  favicon: string;
  homepage_banner_short_description?: string;
  status: number;
  edition_count: number;
  conferences: ConferenceEdition[];
  common_links: {
    flash: CommonLink[];
    quick: CommonLink[];
    other: CommonLink[];
  };
  social_icons: SocialIcon[];
  ads?: Ad[];
  pdfs?: Pdf[];
  live_chat?: LiveChat;
  schedule: {
    day1: ScheduleItem[];
    day2: ScheduleItem[];
    day3: ScheduleItem[];
  };
  schedule_type: number;
  schema_code?: {
    schema_code_json?: string;
    og_site_name?: string;
    g_tag_manager?: string;
    twitter_site_name?: string;
    og_image?: string;
    og_image_width?: number;
    og_image_height?: number;
    twitter_card?: string;
    fb_pages?: string;
    og_locale?: string;
    og_type?: string;
    theme_color?: string;
    author?: string;
    og_image_alt?: string;
    status?: number;
  };
  contact_information?: {
    general_queries?: { email?: string; phone?: string };
    program_enquiry?: { email?: string; whatsapp?: string };
    finance?: { email?: string; phone?: string; extension?: string };
    conference_secretariat?: { email?: string; phone?: string; extension?: string };
    organizer?: { email?: string; phone?: string; extension?: string };
  };
}

// --- Scientific Sessions Types ---

export interface ScientificSession {
  id: number;
  title: string;
  page_url: string;
  description: string;
  related_sessions: string;
  tags: string;
  meta_title: string;
  meta_keywords: string;
  meta_descr: string;
  meta_status: number;
  status: number;
  priority: number;
  home_display: number;
  keyword_page: number;
  sessions_page: number;
}

export interface ScientificSessionsData {
  id: string;
  pc_id: number;
  conference_fullname: string;
  conference_shortname: string;
  session_count: number;
  sessions: ScientificSession[];
}

// --- Speakers (All) Types ---

export interface SpeakerEdition {
  conference_id: number;
  conf_year: string;
  status: number;
  priority: number;
  home_display: number;
  home_priority: number;
}

export interface ProgramEdition extends SpeakerEdition {
  event_day: number;
  presentation: string;
  title: string;
  abstract: string;
  meta_title: string;
  meta_keywords: string;
  meta_description: string;
}

export interface CmsSpeaker {
  speaker_id: number;
  name: string;
  affiliation: string;
  country: string;
  photo: string;
  biography: string;
  is_speaker: boolean;
  is_committee: boolean;
  is_program: boolean;
  testimonial: string;
  testimonial_home: number;
  meta_title: string;
  meta_keywords: string;
  meta_description: string;
  speaker_editions: SpeakerEdition[];
  committee_editions: SpeakerEdition[];
  program_editions: ProgramEdition[];
}

export interface SpeakersData {
  id: string;
  pc_id: number;
  conference_fullname: string;
  conference_shortname: string;
  speaker_count: number;
  committee_count: number;
  program_count: number;
  speakers: CmsSpeaker[];
}

// --- Past Events Types ---

export interface PastEventPerson {
  id: number;
  speaker_id: number;
  name: string;
  affiliation: string;
  country: string;
  photo: string;
  biography: string;
  page_url: string;
  priority: number;
  status: number;
  home_display: number;
  presentation?: string;
  title?: string;
}

export interface PastEventGallery {
  id: number;
  title: string;
  page_url: string;
  image: string;
  alttitle: string;
  mark_banner: number;
  home_image: number;
  status: number;
  priority: number;
  home_display: number;
  conf_year: string;
}

export interface PastEventVideo {
  id: number;
  title: string;
  video_id: string;
  status: number;
  home_display: number;
}

export interface PastEventHashtag {
  hashtag: string;
  rdlink: string;
  url_action: number;
}

export interface PastEvent {
  id: string;
  conference_id: number;
  pc_id: number;
  conference_short_name: string;
  prefix_title: string;
  main_title: string;
  conf_year: string;
  start_dt: string;
  end_dt: string;
  start_date_iso?: string;
  end_date_iso?: string;
  continent: string;
  country_name: string;
  city_name: string;
  short_descr: string;
  overview_heading: string;
  overview: string;
  past_descr: string;
  book_img: string;
  book_pdf: string;
  book_link: string;
  program_img: string;
  program_pdf: string;
  program_link: string;
  gallery_link: string;
  hashtags: PastEventHashtag[];
  status: number;
  gallery: PastEventGallery[];
  videos: PastEventVideo[];
  committee: PastEventPerson[];
  speakers: PastEventPerson[];
  program: PastEventPerson[];
}

// --- Information Pages Types ---

export interface InfoPage {
  page_id: number;
  page_name: string;
  page_url: string;
  meta_title: string;
  meta_description: string;
  meta_keywords: string;
  page_description: string;
}

export interface WelcomeMessage {
  wm_id: number;
  title: string;
  alttitle: string;
  page_url: string;
  description: string;
  sincerely: string;
  speaker_name: string;
  affiliation: string;
  photo: string;
  priority: number;
}

export interface FaqItem {
  faq_id: number;
  title: string;
  page_url: string;
  description: string;
  home_display: number;
  priority: number;
}

export interface ConferenceDate {
  conference_date: string;
  check_in_dt: string;
  check_out_dt: string;
  abstract_dt: string;
  register_dt: string;
}

export interface DeadlineDate {
  deadline_id: number;
  title: string;
  page_url: string;
  deadline_dt: string;
  deadline_type: "registration" | "abstract";
  priority: number;
}

export interface InformationPagesData {
  id: string;
  pc_id: number;
  conference_fullname: string;
  conference_shortname: string;
  page_count: number;
  pages: InfoPage[];
  welcome_count: number;
  welcome_messages: WelcomeMessage[];
  faq_count: number;
  faqs: FaqItem[];
  conference_date: ConferenceDate;
  deadline_count: number;
  deadline_dates: DeadlineDate[];
  privacy_policy?: InfoPage;
  terms_conditions?: InfoPage;
  synced_at: string;
}

// --- Registration Prices Types ---

export interface CatPrice {
  cat_id: number;
  cat_title: string;
  price: string;
}

export interface RegistrationDeadline {
  id: number;
  reg_deadline_id: number;
  deadline_title: string;
  subcat_id: number;
  subcategory_title: string;
  deadline_date: string;
  deadline_short_desc: string;
  cat_prices: CatPrice[];
  status: number;
  priority: number;
}

export interface AccommodationPrices {
  single: string;
  doubl: string;
  tri: string;
  accompanying: string;
  single_status: number;
  doubl_status: number;
  tri_status: number;
  accom_status: number;
}

export interface PaymentGatewayEntry {
  id: number;
  gateway_name: string;
  gateway_mode: "test" | "live";
  credentials: Record<string, string>;
  status: number;
}

export interface EmailConfigEntry {
  id: number;
  provider_name: string;
  provider_mode: "test" | "live";
  credentials: {
    api_key: string;
    from_email?: string;
    from_name?: string;
    smtp_from_email?: string;
    smtp_from_name?: string;
    [key: string]: string | undefined;
  };
  status: number;
  priority: number;
  created_dt: string;
}

export interface WebhookOption {
  id: number;
  webhook_key: string;
  webhook_value: string;
  status: number;
  created_dt: string;
}

export interface RegistrationDiscount {
  id: number;
  email: string;
  perc_register: string | null;
  perc_accom: string | null;
  custom_amount: string | null;
  used_dt: string | null;
  created_dt?: string;
}

export interface RegistrationPricesData {
  id: string;
  pc_id: number;
  conference_fullname: string;
  conference_shortname: string;
  price_count: number;
  prices: RegistrationDeadline[];
  discounts?: RegistrationDiscount[];
  discount_count?: number;
  accommodation: AccommodationPrices;
  payment_gateways: PaymentGatewayEntry[];
  email_configs: EmailConfigEntry[];
  webhook_options: WebhookOption[];
  synced_at: string;
}

/**
 * Resolve active credentials for a given gateway.
 * Only returns gateways with status=1.
 * test status=1 → use test (priority).
 * test status=0 + live status=1 → use live.
 * Both status=0 → null (disabled).
 */
export function resolveGatewayCredentials(
  gateways: PaymentGatewayEntry[],
  gatewayName: string,
): { mode: "test" | "live"; credentials: Record<string, string> } | null {
  const name = gatewayName.toLowerCase();
  const entries = gateways.filter((g) => g.gateway_name.toLowerCase() === name);
  if (entries.length === 0) return null;

  const testEntry = entries.find((g) => g.gateway_mode === "test");
  const liveEntry = entries.find((g) => g.gateway_mode === "live");

  if (testEntry && testEntry.status === 1) {
    return { mode: "test", credentials: testEntry.credentials };
  }
  if (liveEntry && liveEntry.status === 1) {
    return { mode: "live", credentials: liveEntry.credentials };
  }
  return null;
}

/** Resolve active email config (highest priority with status=1). */
export function resolveEmailConfig(
  configs: EmailConfigEntry[],
): EmailConfigEntry | null {
  const active = configs
    .filter((c) => c.status === 1)
    .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
  return active[0] ?? null;
}

/** Resolve webhook config from webhook_options (active entries only). */
export function resolveWebhookConfig(
  options: WebhookOption[],
): { cmsApi: string; cmsId: string; teamsUrl: string | null; globalTeamsUrl: string | null } | null {
  const active = options.filter((o) => o.status === 1);
  const cmsApi = active.find((o) => o.webhook_key === "cms_api")?.webhook_value;
  const cmsId = active.find((o) => o.webhook_key === "cms_id")?.webhook_value;
  if (!cmsApi || !cmsId) return null;
  const teamsUrl = active.find((o) => o.webhook_key === "teams_id")?.webhook_value || null;
  const globalTeamsUrl = active.find((o) => o.webhook_key === "global_teams_id")?.webhook_value || null;
  return { cmsApi, cmsId, teamsUrl, globalTeamsUrl };
}

// --- API ---

export async function getMenuData(): Promise<MenuData | null> {
  try {
    return await cmsFetch<MenuData>(`/menu-pages/${CMS_CONF}`);
  } catch (err) {
    console.error("Failed to fetch menu data:", err);
    return null;
  }
}

export async function getConferenceData(): Promise<ConferenceData | null> {
  try {
    const data = await cmsFetch<ConferenceData>(`/conferences/${CMS_CONF}`);
    // API may return conferences as an object like {"1": [...]} — flatten to array
    if (data && !Array.isArray(data.conferences)) {
      const raw = data.conferences as unknown;
      if (raw && typeof raw === "object") {
        data.conferences = Object.values(raw).flat() as ConferenceEdition[];
      } else {
        data.conferences = [];
      }
    }
    return data;
  } catch (err) {
    console.error("Failed to fetch conference data:", err);
    return null;
  }
}

/**
 * Get the pc_id and latest conference_id for form submissions.
 */
export async function getFormIds(): Promise<{ pcId: number; conferenceId: number }> {
  try {
    const conf = await getConferenceData();
    const pcId = conf?.pc_id ?? (parseInt(CMS_CONF_ID, 10) || 0);
    const latest = conf?.conferences?.find(c => c.is_latest);
    const conferenceId = latest?.conference_id ?? 0;
    return { pcId, conferenceId };
  } catch {
    return { pcId: (parseInt(CMS_CONF_ID, 10) || 0), conferenceId: 0 };
  }
}

/**
 * Scientific sessions list. Pass `{ view: "list" }` for list/grid pages: the
 * wrapper drops the heavy `description`/`related_sessions` HTML so the response
 * stays under Next.js's 2MB data-cache ceiling (and actually caches). Omit it
 * when you need full session bodies.
 */
export async function getScientificSessions(opts?: { view?: "list" }): Promise<ScientificSessionsData | null> {
  try {
    const q = opts?.view === "list" ? "?view=list" : "";
    return await cmsFetch<ScientificSessionsData>(`/scientific-sessions/${CMS_CONF}${q}`, { public: true });
  } catch (err) {
    console.error("Failed to fetch scientific sessions:", err);
    return null;
  }
}

/** Fetch a single scientific session by its page_url slug (full description). */
export async function getScientificSession(slug: string): Promise<ScientificSession | null> {
  try {
    return await cmsFetch<ScientificSession>(`/scientific-sessions/${CMS_CONF}/by-slug/${encodeURIComponent(slug)}`, { public: true });
  } catch (err) {
    // A 404 just means the slug doesn't exist (bots crawl dead/old URLs) — the
    // page renders notFound(). Only log genuine failures (5xx / network).
    if (!(err instanceof CmsError && err.status === 404)) {
      console.error(`Failed to fetch scientific session "${slug}":`, err);
    }
    return null;
  }
}

/** Get conference_short_name. If year is provided, returns that edition's name; otherwise the latest. */
export async function getConfShortName(year?: string): Promise<string> {
  try {
    const conf = await getConferenceData();
    if (year) {
      const edition = conf?.conferences?.find((c) => c.conf_year === year);
      if (edition?.conference_short_name) return decodeHtmlEntities(edition.conference_short_name);
    }
    const latest = conf?.conferences?.find((c) => c.is_latest);
    if (latest?.conference_short_name) return decodeHtmlEntities(latest.conference_short_name);
    if (conf?.shortname) return decodeHtmlEntities(conf.shortname);
  } catch { /* fallback below */ }
  return "Conference";
}

/**
 * Get the latest edition's display short name (e.g. "Nursing-2027").
 * Prefers `short_name_display`, falling back to `conference_short_name`.
 */
export async function getConfDisplayShortName(): Promise<string> {
  try {
    const conf = await getConferenceData();
    const latest = conf?.conferences?.find((c) => c.is_latest);
    const name = latest?.short_name_display || latest?.conference_short_name;
    if (name) return decodeHtmlEntities(name);
    if (conf?.shortname) return decodeHtmlEntities(conf.shortname);
  } catch { /* fallback below */ }
  return "Conference";
}

/** Get the current edition year from the API (e.g. "2026"). */
export async function getCurrentEditionYear(): Promise<string> {
  try {
    const conf = await getConferenceData();
    const latest = conf?.conferences?.find((c) => c.is_latest);
    if (latest?.conf_year) return latest.conf_year;
  } catch { /* fallback below */ }
  return new Date().getFullYear().toString();
}

/**
 * Speakers list. Pass `{ view: "list" }` for list/grid pages: the wrapper drops
 * each speaker's `biography` and truncates `program_editions[].abstract` to a
 * short plaintext excerpt, keeping the response under Next.js's 2MB data-cache
 * ceiling (so it caches instead of refetching the full ~2.3MB every request).
 * All other fields (names, photos, editions, titles, testimonial, meta) are
 * unchanged. Omit `view` only when you genuinely need full bios/abstracts.
 */
export async function getCmsSpeakers(opts?: { view?: "list" }): Promise<SpeakersData | null> {
  try {
    const q = opts?.view === "list" ? "?view=list" : "";
    return await cmsFetch<SpeakersData>(`/speakers/${CMS_CONF}${q}`, { public: true });
  } catch (err) {
    console.error("Failed to fetch CMS speakers:", err);
    return null;
  }
}

/** Fetch a single speaker by slugified name (full bio + program editions). */
export async function getCmsSpeaker(slug: string): Promise<CmsSpeaker | null> {
  try {
    return await cmsFetch<CmsSpeaker>(`/speakers/${CMS_CONF}/by-slug/${encodeURIComponent(slug)}`, { public: true });
  } catch (err) {
    // A 404 just means the slug doesn't exist (bots crawl dead/old URLs) — the
    // page renders notFound(). Only log genuine failures (5xx / network).
    if (!(err instanceof CmsError && err.status === 404)) {
      console.error(`Failed to fetch speaker "${slug}":`, err);
    }
    return null;
  }
}

/** Fetch a single { speaker, program } pair by year + slugified talk title. */
export async function getProgramBySlug(
  year: string,
  slug: string,
): Promise<{ speaker: CmsSpeaker; program: ProgramEdition } | null> {
  try {
    return await cmsFetch<{ speaker: CmsSpeaker; program: ProgramEdition }>(
      `/speakers/${CMS_CONF}/program/${encodeURIComponent(year)}/${encodeURIComponent(slug)}`,
      { public: true },
    );
  } catch (err) {
    // A 404 means the slug definitively doesn't exist (bots crawl dead/old URLs)
    // — `null` tells the caller it may permanently redirect the dead slug.
    if (err instanceof CmsError && err.status === 404) return null;
    // A 5xx / network failure is NOT proof the slug is dead. Returning null here
    // would let a CMS blip 308 every live abstract page to its year listing —
    // and a permanent redirect is cached by Google and browsers. Fail loudly
    // instead so the route 500s and recovers when the CMS does.
    console.error(`Failed to fetch program "${year}/${slug}":`, err);
    throw err;
  }
}

export async function getPastEvents(): Promise<PastEvent[] | null> {
  try {
    return await cmsFetch<PastEvent[]>(`/past-events/${CMS_CONF_ID}`);
  } catch (err) {
    console.error("Failed to fetch past events:", err);
    return null;
  }
}

export async function getInformationPages(): Promise<InformationPagesData | null> {
  try {
    const data = await cmsFetch<InformationPagesData>(`/information-pages/${CMS_CONF}`);
    if (data?.pages) {
      data.pages = data.pages.map((p) => ({
        ...p,
        meta_title: p.meta_title ? decodeHtmlEntities(p.meta_title) : p.meta_title,
        meta_description: p.meta_description ? decodeHtmlEntities(p.meta_description) : p.meta_description,
        meta_keywords: p.meta_keywords ? decodeHtmlEntities(p.meta_keywords) : p.meta_keywords,
      }));
    }
    return data;
  } catch (err) {
    console.error("Failed to fetch information pages:", err);
    return null;
  }
}

export async function getRegistrationPrices(): Promise<RegistrationPricesData | null> {
  try {
    return await cmsFetch<RegistrationPricesData>(`/registration-prices/${CMS_CONF}`);
  } catch (err) {
    console.error("Failed to fetch registration prices:", err);
    return null;
  }
}

// --- Editions Types ---

export interface EditionItem {
  conference_id: number;
  prefix_title: string;
  main_title: string;
  conference_short_name: string;
  short_name_display: string;
  conf_year: string;
  start_dt: string;
  end_dt: string;
  start_date_iso: string;
  end_date_iso: string;
  start_date?: string;
  end_date?: string;
  event_mode: string;
  continent: string;
  country_name: string;
  city_name: string;
  page_url: string;
  url_link?: string;
  status: number;
  about_us?: string;
  is_latest?: boolean;
  page_meta?: {
    Speakers?: PageMetaEntry;
    Committee?: PageMetaEntry;
    Program?: PageMetaEntry;
  };
}

export interface EditionsData {
  id: string;
  pc_id: number;
  conference_fullname: string;
  conference_shortname: string;
  edition_count: number;
  editions: EditionItem[];
}

interface EditionsGroup {
  url_link?: string;
  editions: EditionItem[];
  [key: string]: unknown;
}

export interface UpcomingEdition {
  id: string;
  pc_id: number;
  conference_fullname: string;
  conference_shortname: string;
  url_link: string;
  edition: EditionItem;
}

export async function getUpcomingEditions(): Promise<UpcomingEdition[]> {
  try {
    return await cmsFetch<UpcomingEdition[]>(`/editions/upcoming`);
  } catch (err) {
    console.error("Failed to fetch upcoming editions:", err);
    return [];
  }
}

export async function getEditions(): Promise<EditionsData | null> {
  try {
    const result = await cmsFetch<EditionsGroup[] | EditionsData | EditionItem[]>(`/editions/${CMS_CONF}`);
    if (Array.isArray(result)) {
      // data[] -> editions[] structure: flatten all editions from each group
      if (result.length > 0 && "editions" in result[0]) {
        const allEditions = (result as EditionsGroup[]).flatMap((g) =>
          (g.editions ?? []).map((e) => ({ ...e, url_link: e.url_link || (g.url_link as string) }))
        );
        return { id: "", pc_id: 0, conference_fullname: "", conference_shortname: "", edition_count: allEditions.length, editions: allEditions };
      }
      // flat array of EditionItem
      return { id: "", pc_id: 0, conference_fullname: "", conference_shortname: "", edition_count: result.length, editions: result as EditionItem[] };
    }
    return result as EditionsData;
  } catch (err) {
    console.error("Failed to fetch editions:", err);
    return null;
  }
}

/** Decode common HTML entities (e.g. &amp; → &). */
export function decodeHtmlEntities(str: string): string {
  const named: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    ldquo: "“",
    rdquo: "”",
    lsquo: "‘",
    rsquo: "’",
    sbquo: "‚",
    bdquo: "„",
    mdash: "—",
    ndash: "–",
    hellip: "…",
    laquo: "«",
    raquo: "»",
    copy: "©",
    reg: "®",
    trade: "™",
    middot: "·",
    bull: "•",
    deg: "°",
  };
  let prev = "";
  let result = str;
  // Loop to handle double/triple-encoded entities (e.g. &amp;amp; → &amp; → &)
  while (result !== prev) {
    prev = result;
    result = result
      .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)))
      .replace(/&#[xX]([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&([a-zA-Z]+);/g, (m, name) => (name in named ? named[name] : m));
  }
  return result;
}

/** Get page_meta for a specific edition year and page type (Speakers, Committee, Program). */
export async function getPageMeta(
  year: string,
  pageType: "Speakers" | "Committee" | "Program",
): Promise<PageMetaEntry | null> {
  try {
    const editions = await getEditions();
    const edition = editions?.editions?.find((e) => e.conf_year === year);
    const meta = edition?.page_meta?.[pageType];
    if (!meta) return null;
    return {
      meta_title: meta.meta_title ? decodeHtmlEntities(meta.meta_title) : undefined,
      meta_keywords: meta.meta_keywords ? decodeHtmlEntities(meta.meta_keywords) : undefined,
      meta_description: meta.meta_description ? decodeHtmlEntities(meta.meta_description) : undefined,
    };
  } catch {
    return null;
  }
}

/** Generate a URL slug from a name, e.g. "Sergei A Grando" → "sergei-a-grando" */
export function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
