import { NextResponse } from "next/server";
import {
  getCurrentEditionYear,
  getScientificSessions,
  getCmsSpeakers,
  getPastEvents,
  toSlug,
} from "@/lib/cms";
import { site } from "@/content/site";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function urlEntry(loc: string, lastmod: string, priority: string): string {
  return [
    `  <url>`,
    `    <loc>${esc(loc)}</loc>`,
    `    <lastmod>${lastmod}</lastmod>`,
    `    <priority>${priority}</priority>`,
    `  </url>`,
  ].join("\n");
}

export async function GET() {
  const today = new Date().toISOString().split("T")[0];

  const [year, sessionsData, speakersData, pastEvents] = await Promise.all([
    getCurrentEditionYear().catch(() => site.dates.year),
    getScientificSessions({ view: 'list' }).catch(() => null),
    getCmsSpeakers({ view: 'list' }).catch(() => null),
    getPastEvents().catch(() => null),
  ]);
  // Always include the canonical current-edition year pages, even when the
  // CMS lookup falls back to `new Date().getFullYear()` mid-year-rollover.
  const editionYears = new Set<string>([site.dates.year, year]);

  const entries: string[] = [];
  const seenLocs = new Set<string>();
  const pushEntry = (loc: string, priority: string) => {
    if (seenLocs.has(loc)) return;
    seenLocs.add(loc);
    entries.push(urlEntry(loc, today, priority));
  };
  const events = (pastEvents ?? []).filter((e) => e.status === 1);

  /* ── 1. Main Pages ────────────────────────────────────────────── */
  const mainPages = [
    { path: "/", priority: "1.0" }, // homepage = SITE_URL + "/" (slash), matches canonical (/dental pattern)
    { path: "/about/about-organizer", priority: "0.8" },
    { path: "/contact", priority: "0.8" },
    { path: "/information/faq", priority: "0.8" },
    { path: "/information/guidelines", priority: "0.8" },
    { path: "/information/important-dates", priority: "0.8" },
    { path: "/information/venue", priority: "0.8" },
    { path: "/information/accommodation", priority: "0.8" },
    { path: "/information/conference-brochure", priority: "0.8" },
    { path: "/about/past-events", priority: "0.8" },
    { path: "/about/testimonials-reviews", priority: "0.8" },
    { path: "/gallery", priority: "0.8" },
    { path: "/video-gallery", priority: "0.8" },
    { path: "/submit-abstract", priority: "0.8" },
    { path: "/register", priority: "0.8" },
    { path: "/program/scientific-sessions", priority: "0.8" },
    { path: "/program/scientific-program", priority: "0.8" },
    { path: "/scientific-committee", priority: "0.8" },
    { path: "/speakers", priority: "0.8" },
    { path: "/terms-and-conditions", priority: "0.5" },
    { path: "/privacy-policy", priority: "0.5" },
    { path: "/cpd-accreditation", priority: "0.5" },
  ];

  for (const p of mainPages) {
    pushEntry(`${SITE_URL}${p.path}`, p.priority);
  }

  /* ── 2. Edition Specific Pages ────────────────────────────────── */
  for (const e of events) {
    pushEntry(`${SITE_URL}/${e.conf_year}`, "0.8");
  }

  for (const e of events) {
    pushEntry(`${SITE_URL}/scientific-committee/${e.conf_year}`, "0.8");
  }
  for (const y of editionYears) pushEntry(`${SITE_URL}/scientific-committee/${y}`, "0.8");

  for (const e of events) {
    pushEntry(`${SITE_URL}/speakers/${e.conf_year}`, "0.8");
  }
  for (const y of editionYears) pushEntry(`${SITE_URL}/speakers/${y}`, "0.8");

  /* ── 3. Speaker Pages ─────────────────────────────────────────── */
  const allSpeakers = speakersData?.speakers ?? [];
  const activeSpeakers = allSpeakers.filter(
    (sp) => sp.is_speaker && sp.speaker_editions?.some((e) => e.status === 1)
  );
  for (const sp of activeSpeakers) {
    pushEntry(`${SITE_URL}/speaker/${toSlug(sp.name)}`, "0.8");
  }

  /* ── 4. Scientific Program Year Pages ────────────────────────── */
  for (const e of events) {
    pushEntry(`${SITE_URL}/program/scientific-program/${e.conf_year}`, "0.8");
  }
  for (const y of editionYears) pushEntry(`${SITE_URL}/program/scientific-program/${y}`, "0.8");

  /* ── 5. Individual Program Pages ─────────────────────────────── */
  // CMS often carries duplicate program_editions rows for the same talk
  // (different `presentation` modes — Keynote In-Person + Poster Virtual,
  // etc.). The slug derived from title collapses them, so pushEntry's
  // global dedupe set drops the duplicates.
  const programSpeakers = allSpeakers.filter(
    (sp) => sp.is_program && sp.program_editions?.some((e) => e.status === 1)
  );
  for (const sp of programSpeakers) {
    for (const pe of sp.program_editions ?? []) {
      if (pe.status !== 1 || !pe.title) continue;
      pushEntry(`${SITE_URL}/program/scientific-program/${pe.conf_year}/${toSlug(pe.title)}`, "0.8");
    }
  }

  /* ── 6. Session / Keyword Pages ───────────────────────────────── */
  const sessionsSeen = new Set<string>();
  // Index active sessions flagged as a real listing page or an SEO keyword
  // landing page. A disabled (status!=1) session never belongs in the sitemap
  // even if it still carries a keyword_page flag.
  const sessions = (sessionsData?.sessions ?? [])
    .slice()
    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0))
    .filter((s) => {
      if (!(s.status === 1 && (s.sessions_page === 1 || s.keyword_page === 1))) return false;
      if (sessionsSeen.has(s.page_url)) return false;
      sessionsSeen.add(s.page_url);
      return true;
    });
  for (const s of sessions) {
    pushEntry(`${SITE_URL}/program/scientific-sessions/${s.page_url}`, "0.9");
  }

  /* ── 7. Gallery Year Pages ────────────────────────────────────── */
  const galleryEvents = events.filter((e) => e.gallery && e.gallery.length > 0);
  for (const e of galleryEvents) {
    pushEntry(`${SITE_URL}/gallery/${e.conf_year}`, "0.8");
  }

  const xml = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
    ...entries,
    `</urlset>`,
  ].join("\n");

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
