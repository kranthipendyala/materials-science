// ============================================================
// GLOBAL TEMPLATE CONFIGURATION
// Edit this file to customize the site for your specific event.
// ============================================================

export const site = {
  /** Display name shown in headers, footers, and metadata */
  siteName: "Nursing Conferences 2026",

  /** Short acronym used in breadcrumbs and year labels (e.g. "IDC", "ICML") */
  acronym: "NURS",

  /** Current edition number (e.g. "7th Edition") */
  edition: "Nth Edition",

  /** Tagline shown on banners */
  tagline: "Share \u2022 Collaborate \u2022 Innovate",

  /** Full conference title used in hero banner and metadata */
  conferenceTitle: "International Conference on\nNursing Research",

  /** Discipline / topic label shown in banner highlight */
  disciplineHighlight: "Nursing Research",

  /** Conference theme (shown in About section) */
  theme: "Advancing Nursing: Bridging Research and Practice",

  /** Event format label */
  eventFormat: "Hybrid Event",

  /** Conference dates */
  dates: {
    display: "March 19\u201321, 2026",
    day1: "March 19, 2026",
    day2: "March 20, 2026",
    day3: "March 21, 2026",
    year: "2026",
  },

  /** Location info */
  location: {
    city: "Singapore",
    country: "Singapore",
    display: "Singapore",
    venueName: "Conference Venue Hotel",
    venueAddress: "Singapore",
  },

  /** Contact info */
  contact: {
    phone: "+1 (702) 988-2320",
    whatsapp: "+1 (640) 666-9566",
    emailProgram: "program@example.com",
    emailGeneral: "info@example.com",
    emailFinance: "finance@example.com",
    emailSecretary: "secretary@example.com",
    emailOrganizer: "organizer@example.com",
  },

  /** Organizer info */
  organizer: {
    name: "Magnus Group LLC",
    url: "https://www.magnusgroup.org/",
    address: "150 South Wacker Drive #2400\nChicago, IL 60606, USA",
  },

  /** Social media placeholder URLs */
  socials: {
    facebook: "#",
    twitter: "#",
    youtube: "#",
    blog: "#",
    wordpress: "#",
    whatsapp: "#",
  },

  /** Default SEO fields */
  seo: {
    title: "Nursing Conferences 2026 | Singapore Nursing Research Conference",
    description: "Nursing Conferences 2026 is the largest Nursing conference in the Asia Pacific Region, held March 19-21, 2026 in Singapore.",
    keywords: "Nursing Conferences 2026, Nursing Research Conferences, Nursing Congress, Singapore Nursing Conference",
    ogSiteName: "Nursing Conferences 2026",
    /** Default OG image URL (1200×628). Override per-page via buildMetadata({ ogImage }) */
    ogImage: "",
    /** Twitter handle e.g. "@myconf" */
    twitterHandle: "",
  },

  /** Google Maps embed URL for venue (replace with your actual embed URL) */
  venueMapEmbed: "",

  /** Copyright year range */
  copyrightYears: "2025-26",
} as const;

export type SiteConfig = typeof site;
