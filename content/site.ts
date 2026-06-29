// ============================================================
// GLOBAL TEMPLATE CONFIGURATION
// Edit this file to customize the site for your specific event.
// ============================================================

export const site = {
  /** Display name shown in headers, footers, and metadata */
  siteName: "Materials Science Conferences 2027",

  /** Short acronym used in breadcrumbs and year labels (e.g. "IDC", "ICML") */
  acronym: "ICMSE",

  /** Current edition number (e.g. "7th Edition") */
  edition: "10th Edition",

  /** Tagline shown on banners */
  tagline: "Share • Collaborate • Innovate",

  /** Full conference title used in hero banner and metadata */
  conferenceTitle: "International Conference on\nMaterials Science and Engineering",

  /** Discipline / topic label shown in banner highlight */
  disciplineHighlight: "Materials Science",

  /** Conference theme (shown in About section) */
  theme: "Innovations in Materials Science and Engineering for Future Technologies",

  /** Event format label */
  eventFormat: "Hybrid Event",

  /** Conference dates */
  dates: {
    display: "March 18–20, 2027",
    day1: "March 18, 2027",
    day2: "March 19, 2027",
    day3: "March 20, 2027",
    year: "2027",
  },

  /** Location info */
  location: {
    city: "Singapore",
    country: "Singapore",
    display: "Singapore",
    venueName: "Village Hotel Changi",
    venueAddress: "1 Netheravon Rd, Singapore 508502",
  },

  /** Contact info */
  contact: {
    phone: "+1 (702) 988-2320",
    whatsapp: "+1 (640) 666-9566",
    emailProgram: "materials@magnusconference.com",
    emailGeneral: "materials@magnusconferences.org",
    emailFinance: "finance@magnusconference.com",
    emailSecretary: "secretary@magnusconference.com",
    emailOrganizer: "info@magnusconference.com",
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
    title: "Materials Science Conferences 2027 | Singapore Materials Science Conference",
    description: "Materials Science Conferences 2027 (ICMSE 2027) is the 10th Edition of the International Conference on Materials Science and Engineering, held March 18-20, 2027 in Singapore as a hybrid event.",
    keywords: "Materials Science Conference, Materials Science Conference 2027, Materials Conferences, Materials Conference, Materials Congress, ICMSE 2027, Singapore Materials Science Conference",
    ogSiteName: "ICMSE 2027 | Materials Science Conference",
    /** Default OG image URL (1200×628). Override per-page via buildMetadata({ ogImage }) */
    ogImage: "https://magnus-group.s3.amazonaws.com/materials/banner/meta.jpg",
    /** Twitter handle e.g. "@myconf" */
    twitterHandle: "@MatScienceEvent",
  },

  /** Google Maps embed URL for venue (replace with your actual embed URL) */
  venueMapEmbed: "",

  /** Copyright year range */
  copyrightYears: "2026-27",
} as const;

export type SiteConfig = typeof site;
