const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:3001/api";

async function apiFetch<T>(endpoint: string): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const res = await fetch(url, { cache: "no-store" });

  if (res.status === 404) {
    return null as T;
  }

  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText} for ${url}`);
  }

  return res.json();
}

// --- Types ---

export interface Speaker {
  slug: string;
  name: string;
  title?: string;
  designation?: string;
  university?: string;
  country?: string;
  image?: string;
  biography?: string;
  presentations?: Presentation[];
  year?: string | number;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  updatedAt?: string;
}

export interface Presentation {
  title: string;
  type: string;
  year: string | number;
  slug?: string;
  sessionSlug?: string;
}

export interface Session {
  slug: string;
  title: string;
  description?: string;
  relatedSessions?: { title: string; slug: string }[];
  speakers?: SessionSpeaker[];
  committeeMembers?: CommitteeMember[];
  tags?: string[];
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  updatedAt?: string;
}

export interface SessionSpeaker {
  name: string;
  slug: string;
  designation?: string;
  university?: string;
  title: string;
  type: string;
  abstractSlug?: string;
  image?: string;
}

export interface CommitteeMember {
  name: string;
  slug?: string;
  designation?: string;
  image?: string;
}

export interface ProgramItem {
  slug: string;
  year: string | number;
  title: string;
  abstractText?: string;
  biography?: string;
  speaker: {
    name: string;
    slug: string;
    designation?: string;
    university?: string;
    country?: string;
    image?: string;
  };
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  updatedAt?: string;
}

export interface ProgramDay {
  dayLabel: string;
  date: string;
  items: ProgramDayItem[];
}

export interface ProgramDayItem {
  type: string;
  title: string;
  abstractSlug: string;
  speakerName: string;
  speakerSlug: string;
  speakerDesignation?: string;
  speakerImage?: string;
  excerpt?: string;
}

export interface ProgramLanding {
  year: string | number;
  days: ProgramDay[];
}

export interface SessionListItem {
  slug: string;
  title: string;
  order?: number;
}

export interface SpeakerListItem {
  slug: string;
  name: string;
  designation?: string;
  university?: string;
  country?: string;
  image?: string;
  title?: string;
  titleSlug?: string;
}

export interface PageMeta {
  title: string;
  description: string;
  keywords?: string;
  canonical?: string;
  robots?: string;
  ogImage?: string;
}

export interface RegistrationOrder {
  orderId: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  registrationType: string;
  registrationPrice: number;
  participants: number;
  totalPrice: number;
  currency: string;
}

// --- Placeholder Data ---

const placeholderSpeakers: SpeakerListItem[] = [
  { slug: "dr-alex-morgan", name: "Dr. Alex Morgan", designation: "Professor", university: "University of Research", country: "United States", image: "/images/placeholder-speaker.jpg", title: "Advances in Research Methodology", titleSlug: "advances-in-research-methodology" },
  { slug: "prof-jamie-lee", name: "Prof. Jamie Lee", designation: "Professor", university: "Institute of Technology", country: "United Kingdom", image: "/images/placeholder-speaker.jpg", title: "Innovation in Applied Sciences", titleSlug: "innovation-in-applied-sciences" },
  { slug: "dr-sam-rivera", name: "Dr. Sam Rivera", designation: "Professor", university: "National University", country: "Germany", image: "/images/placeholder-speaker.jpg", title: "Emerging Technologies", titleSlug: "emerging-technologies" },
  { slug: "prof-taylor-chen", name: "Prof. Taylor Chen", designation: "Professor", university: "Academy of Sciences", country: "China", image: "/images/placeholder-speaker.jpg", title: "Data Analytics and AI", titleSlug: "data-analytics-and-ai" },
  { slug: "dr-jordan-blake", name: "Dr. Jordan Blake", designation: "Professor", university: "Research Institute", country: "France", image: "/images/placeholder-speaker.jpg", title: "Sustainability and Innovation", titleSlug: "sustainability-and-innovation" },
  { slug: "prof-casey-kim", name: "Prof. Casey Kim", designation: "Professor", university: "Seoul National University", country: "South Korea", image: "/images/placeholder-speaker.jpg", title: "Interdisciplinary Approaches", titleSlug: "interdisciplinary-approaches" },
  { slug: "dr-robin-patel", name: "Dr. Robin Patel", designation: "Professor", university: "University of Melbourne", country: "Australia", image: "/images/placeholder-speaker.jpg", title: "Applied Research Methods", titleSlug: "applied-research-methods" },
  { slug: "prof-dana-fischer", name: "Prof. Dana Fischer", designation: "Professor", university: "ETH Zurich", country: "Switzerland", image: "/images/placeholder-speaker.jpg", title: "Future Trends and Directions", titleSlug: "future-trends-and-directions" },
  { slug: "dr-avery-quinn", name: "Dr. Avery Quinn", designation: "Professor", university: "Technical University", country: "Canada", image: "/images/placeholder-speaker.jpg", title: "Best Practices in the Field", titleSlug: "best-practices-in-the-field" },
  { slug: "prof-riley-brooks", name: "Prof. Riley Brooks", designation: "Professor", university: "Stanford University", country: "United States", image: "/images/placeholder-speaker.jpg", title: "Case Studies and Applications", titleSlug: "case-studies-and-applications" },
];

const placeholderSessions: SessionListItem[] = [
  { slug: "emerging-technologies", title: "Emerging Technologies", order: 1 },
  { slug: "applied-research-methods", title: "Applied Research Methods", order: 2 },
  { slug: "data-analytics-and-ai", title: "Data Analytics and AI", order: 3 },
  { slug: "sustainability-and-innovation", title: "Sustainability and Innovation", order: 4 },
  { slug: "interdisciplinary-approaches", title: "Interdisciplinary Approaches", order: 5 },
  { slug: "best-practices", title: "Best Practices in the Field", order: 6 },
  { slug: "future-trends", title: "Future Trends and Directions", order: 7 },
  { slug: "case-studies", title: "Case Studies and Applications", order: 8 },
  { slug: "workshop-sessions", title: "Workshop Sessions", order: 9 },
  { slug: "panel-discussions", title: "Panel Discussions", order: 10 },
];

const placeholderSpeakerDetail: Speaker = {
  slug: "dr-alex-morgan",
  name: "Dr. Alex Morgan",
  title: "Advances in Research Methodology",
  designation: "Professor",
  university: "University of Research",
  country: "United States",
  image: "/images/placeholder-speaker.jpg",
  biography: "Dr. Alex Morgan is a distinguished professor with extensive research experience. Their work focuses on advancing research methodologies and fostering interdisciplinary collaboration. They have published numerous peer-reviewed articles and have been recognized with several awards for contributions to the field.",
  presentations: [
    { title: "Advances in Research Methodology", type: "Keynote", year: "YYYY", slug: "advances-in-research-methodology", sessionSlug: "emerging-technologies" },
  ],
  year: "YYYY",
};

const placeholderSessionDetail: Session = {
  slug: "emerging-technologies",
  title: "Emerging Technologies",
  description: "This session explores the latest advances in emerging technologies, including their applications, challenges, and future directions. Leading researchers will share insights on transformative innovations shaping the field.",
  relatedSessions: [
    { title: "Applied Research Methods", slug: "applied-research-methods" },
    { title: "Data Analytics and AI", slug: "data-analytics-and-ai" },
  ],
  speakers: [
    { name: "Dr. Alex Morgan", slug: "dr-alex-morgan", designation: "Professor, University of Research", title: "Advances in Research Methodology", type: "Keynote", image: "/images/placeholder-speaker.jpg" },
  ],
  committeeMembers: [
    { name: "Dr. Alex Morgan", slug: "dr-alex-morgan", designation: "University of Research, United States", image: "/images/placeholder-speaker.jpg" },
  ],
};

const placeholderProgramLanding: ProgramLanding = {
  year: "YYYY",
  days: [
    {
      dayLabel: "Day 1",
      date: "Month DD, YYYY",
      items: [
        { type: "Keynote", title: "Advances in Research Methodology", abstractSlug: "advances-in-research-methodology", speakerName: "Dr. Alex Morgan", speakerSlug: "dr-alex-morgan", speakerDesignation: "University of Research, United States", speakerImage: "/images/placeholder-speaker.jpg" },
        { type: "Oral Presentation", title: "Innovation in Applied Sciences", abstractSlug: "innovation-in-applied-sciences", speakerName: "Prof. Jamie Lee", speakerSlug: "prof-jamie-lee", speakerDesignation: "Institute of Technology, United Kingdom", speakerImage: "/images/placeholder-speaker.jpg" },
      ],
    },
    {
      dayLabel: "Day 2",
      date: "Month DD+1, YYYY",
      items: [
        { type: "Keynote", title: "Emerging Technologies", abstractSlug: "emerging-technologies", speakerName: "Dr. Sam Rivera", speakerSlug: "dr-sam-rivera", speakerDesignation: "National University, Germany", speakerImage: "/images/placeholder-speaker.jpg" },
        { type: "Oral Presentation", title: "Data Analytics and AI", abstractSlug: "data-analytics-and-ai", speakerName: "Prof. Taylor Chen", speakerSlug: "prof-taylor-chen", speakerDesignation: "Academy of Sciences, China", speakerImage: "/images/placeholder-speaker.jpg" },
      ],
    },
    {
      dayLabel: "Day 3",
      date: "Month DD+2, YYYY",
      items: [
        { type: "Keynote", title: "Sustainability and Innovation", abstractSlug: "sustainability-and-innovation", speakerName: "Dr. Jordan Blake", speakerSlug: "dr-jordan-blake", speakerDesignation: "Research Institute, France", speakerImage: "/images/placeholder-speaker.jpg" },
        { type: "Oral Presentation", title: "Future Trends and Directions", abstractSlug: "future-trends-and-directions", speakerName: "Prof. Dana Fischer", speakerSlug: "prof-dana-fischer", speakerDesignation: "ETH Zurich, Switzerland", speakerImage: "/images/placeholder-speaker.jpg" },
      ],
    },
  ],
};

// --- API Functions ---

export async function getSpeaker(slug: string): Promise<Speaker | null> {
  try {
    return await apiFetch<Speaker | null>(`/speakers/${slug}`);
  } catch {
    return { ...placeholderSpeakerDetail, slug };
  }
}

export async function getSpeakersList(): Promise<SpeakerListItem[]> {
  try {
    return await apiFetch<SpeakerListItem[]>(`/speakers`) || placeholderSpeakers;
  } catch {
    return placeholderSpeakers;
  }
}

export async function getSession(slug: string): Promise<Session | null> {
  try {
    return await apiFetch<Session | null>(`/sessions/${slug}`);
  } catch {
    return { ...placeholderSessionDetail, slug };
  }
}

export async function getSessionsList(): Promise<SessionListItem[]> {
  try {
    return await apiFetch<SessionListItem[]>(`/sessions`) || placeholderSessions;
  } catch {
    return placeholderSessions;
  }
}

export async function getProgramItem(year: string, slug: string): Promise<ProgramItem | null> {
  try {
    return await apiFetch<ProgramItem | null>(`/program/${year}/${slug}`);
  } catch {
    return null;
  }
}

export async function getProgramLanding(year?: string): Promise<ProgramLanding | null> {
  try {
    const endpoint = year ? `/program/${year}` : `/program/latest`;
    return await apiFetch<ProgramLanding | null>(endpoint) || placeholderProgramLanding;
  } catch {
    return placeholderProgramLanding;
  }
}

export async function getProgramYears(): Promise<string[]> {
  try {
    return await apiFetch<string[]>(`/program/years`) || ["YYYY"];
  } catch {
    return ["YYYY"];
  }
}

export async function getRegistrationOrder(token: string): Promise<RegistrationOrder | null> {
  try {
    return await apiFetch<RegistrationOrder | null>(`/registration/order?token=${token}`);
  } catch {
    return null;
  }
}

export async function getPageMeta(pageName: string): Promise<PageMeta | null> {
  try {
    return await apiFetch<PageMeta | null>(`/meta/${pageName}`);
  } catch {
    return null;
  }
}

// Sitemap helpers
export async function getAllSpeakerSlugs(): Promise<{ slug: string; updatedAt?: string }[]> {
  try {
    return await apiFetch(`/sitemap/speakers`) || placeholderSpeakers.map(s => ({ slug: s.slug }));
  } catch {
    return placeholderSpeakers.map(s => ({ slug: s.slug }));
  }
}

export async function getAllSessionSlugs(): Promise<{ slug: string; updatedAt?: string }[]> {
  try {
    return await apiFetch(`/sitemap/sessions`) || placeholderSessions.map(s => ({ slug: s.slug }));
  } catch {
    return placeholderSessions.map(s => ({ slug: s.slug }));
  }
}

export async function getAllProgramSlugs(): Promise<{ year: string; slug: string; updatedAt?: string }[]> {
  try {
    return await apiFetch(`/sitemap/program`) || [];
  } catch {
    return [];
  }
}
