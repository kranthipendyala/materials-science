import { NextResponse } from "next/server";
import {
  getConferenceData,
  getCmsSpeakers,
  getPastEvents,
  toSpeakerPhoto,
  toS3Url,
} from "@/lib/cms";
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

function titleFromFilename(url: string): string {
  const filename = url.split("/").pop() ?? "";
  const name = filename.replace(/\.[^.]+$/, "");
  return name
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

function imageEntry(url: string, title?: string): string {
  // Image sitemap <loc>s must be absolute URLs. Skip anything relative —
  // notably the /materials-science/images/placeholder-speaker.jpg fallback
  // toSpeakerPhoto() returns for photo-less speakers (the basePath prefix
  // made the old startsWith("/images/") guard miss it), plus any stray
  // relative CMS path.
  if (!url || !/^https?:\/\//i.test(url)) return "";
  const loc = esc(url);
  return title
    ? `      <image:image>\n        <image:loc>${loc}</image:loc>\n        <image:title>${esc(title)}</image:title>\n      </image:image>`
    : `      <image:image>\n        <image:loc>${loc}</image:loc>\n      </image:image>`;
}

function urlBlock(loc: string, images: string[], lastmod?: string): string {
  const filtered = images.filter(Boolean);
  if (filtered.length === 0) return "";
  const lines = [
    `  <url>`,
    `    <loc>${esc(loc)}</loc>`,
  ];
  if (lastmod) lines.push(`    <lastmod>${lastmod}</lastmod>`);
  lines.push(...filtered, `  </url>`);
  return lines.join("\n");
}

export async function GET() {
  const [confData, speakersData, pastEvents] = await Promise.all([
    getConferenceData().catch(() => null),
    getCmsSpeakers({ view: 'list' }).catch(() => null),
    getPastEvents().catch(() => null),
  ]);

  const today = new Date().toISOString().split("T")[0];
  const blocks: string[] = [];

  /* ── 1. Home Page ─────────────────────────────────────────────────── */
  {
    const images: string[] = [];

    if (confData?.web_logo) {
      images.push(imageEntry(toS3Url(confData.web_logo), `${confData.fullname} Logo`));
    }

    if (confData?.web_banner) {
      try {
        const banners: string[] = JSON.parse(confData.web_banner);
        banners.forEach((b, i) => {
          if (b) images.push(imageEntry(toS3Url(b), `${confData.fullname} Banner ${i + 1}`));
        });
      } catch { /* ignore malformed JSON */ }
    }

    if (confData?.footer_logo && confData.footer_logo !== confData.web_logo) {
      images.push(imageEntry(toS3Url(confData.footer_logo), `${confData.fullname} Footer Logo`));
    }

    blocks.push(urlBlock(`${SITE_URL}/`, images, today)); // homepage = slash, matches canonical (/dental pattern)
  }

  /* ── 2. Speaker Pages — edition wise ─────────────────────────────── */
  const allSpeakers = speakersData?.speakers ?? [];

  const speakerYears = new Set<string>();
  for (const sp of allSpeakers) {
    if (!sp.is_speaker) continue;
    for (const e of sp.speaker_editions ?? []) {
      if (e.status === 1) speakerYears.add(e.conf_year);
    }
  }

  const sortedYears = [...speakerYears].sort().reverse();
  for (const year of sortedYears) {
    const yearSpeakers = allSpeakers
      .filter((sp) => sp.is_speaker && sp.speaker_editions?.some((e) => e.conf_year === year && e.status === 1))
      .sort((a, b) => {
        const pa = a.speaker_editions?.find((e) => e.conf_year === year)?.priority ?? 999;
        const pb = b.speaker_editions?.find((e) => e.conf_year === year)?.priority ?? 999;
        return pa - pb;
      });

    const images: string[] = [];
    for (const sp of yearSpeakers) {
      // imageEntry() drops the placeholder (relative URL) for photo-less speakers.
      images.push(imageEntry(toSpeakerPhoto(sp.photo), sp.name));
    }
    blocks.push(urlBlock(`${SITE_URL}/speakers/${year}`, images, today));
  }

  /* ── 3. Gallery Pages — edition wise, sorted by priority ────────── */
  const events = (pastEvents ?? []).filter((e) => e.status === 1);

  for (const event of events) {
    const galleryItems = (event.gallery ?? [])
      .filter((g) => g.status === 1)
      .sort((a, b) => (a.priority ?? 999) - (b.priority ?? 999));
    if (galleryItems.length === 0) continue;

    const images = galleryItems.map((g) =>
      imageEntry(toS3Url(g.image), titleFromFilename(g.image))
    );
    blocks.push(urlBlock(`${SITE_URL}/gallery/${event.conf_year}`, images, today));
  }

  const xml = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"`,
    `        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`,
    ...blocks.filter(Boolean),
    `</urlset>`,
  ].join("\n");

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
