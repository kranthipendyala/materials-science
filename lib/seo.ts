import type { Metadata } from "next";
import { site } from "@/content/site";
import { toS3Url } from "@/lib/cms";

/** Canonical Organization @id — must match the Organization JSON-LD declared in layout.tsx. */
export const CANONICAL_ORG_ID = "https://magnusconferences.com/#organization";

/** Canonical production site URL. Used as the WebSite @id base when env points at a preview/vercel domain. */
export const CANONICAL_SITE_URL = "https://magnusconferences.com";

/**
 * Canonical production base URL, INCLUDING the /materials-science basePath.
 * Hardcoded on purpose — canonical/OG/sitemap URLs must never reflect the
 * request host, a *.vercel.app preview, the proxy host, or localhost.
 */
export const SITE_URL = `${CANONICAL_SITE_URL}/materials-science`;

/**
 * Normalize a raw JSON-LD string (typically from CMS) so all @id values use canonical domains.
 * - Rewrites magnusgroup.org and www.magnusgroup.org organization @ids → CANONICAL_ORG_ID
 * - Rewrites materials-science.vercel.app (and other vercel preview hosts) → CANONICAL_SITE_URL
 */
export function normalizeJsonLdString(raw: string): string {
  if (!raw) return raw;
  return raw
    .replace(/https?:\/\/(?:www\.)?magnusgroup\.org\/?#organization/gi, CANONICAL_ORG_ID)
    .replace(/https?:\/\/materials-science(?:[a-z0-9-]*)?\.vercel\.app/gi, CANONICAL_SITE_URL);
}

/**
 * Remove the canonical Organization node from a JSON-LD @graph string.
 *
 * The root layout emits a single Organization (CANONICAL_ORG_ID) on every page,
 * and every page's WebPage node references it by @id. The CMS homepage graph
 * repeats that same Organization, so the homepage ends up with two nodes sharing
 * one @id — invalid duplicate structured data. Strip the graph's copy so only
 * the layout's node remains; @id references still resolve to it.
 *
 * Only a node that is BOTH an Organization AND carries the canonical @id is
 * removed, so an unrelated org node (e.g. a venue) would be left intact. Call
 * after normalizeJsonLdString so CMS @ids are already rewritten to canonical.
 */
export function stripGraphOrganization(raw: string): string {
  if (!raw) return raw;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return raw; // not parseable JSON — leave untouched rather than risk corrupting it
  }
  if (!parsed || typeof parsed !== "object" || !Array.isArray((parsed as { "@graph"?: unknown })["@graph"])) {
    return raw;
  }
  const graph = parsed as { "@graph": Array<Record<string, unknown>> };
  const isCanonicalOrg = (node: Record<string, unknown>): boolean => {
    const t = node["@type"];
    const isOrg = t === "Organization" || (Array.isArray(t) && t.includes("Organization"));
    return isOrg && node["@id"] === CANONICAL_ORG_ID;
  };
  const filtered = graph["@graph"].filter((n) => !isCanonicalOrg(n));
  if (filtered.length === graph["@graph"].length) return raw; // nothing removed
  graph["@graph"] = filtered;
  return JSON.stringify(parsed);
}

/** Decode common HTML entities (e.g. &amp; → &), handles double-encoding. */
function decodeEntities(str: string): string {
  let prev = "";
  let result = str;
  while (result !== prev) {
    prev = result;
    result = result
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }
  return result;
}

export function getCanonicalUrl(pathname: string): string {
  const cleanPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  // Homepage canonical is SITE_URL with NO trailing slash — one consistent form
  // matching every inner page, and matching layout's canonical (also SITE_URL),
  // so the homepage never emits a slash/no-slash pair. skipTrailingSlashRedirect
  // keeps /materials-science/ serving 200, so both forms work; no-slash is canonical.
  if (cleanPath === "/") return SITE_URL;
  return `${SITE_URL}${cleanPath}`;
}

export function buildMetadata({
  title,
  description,
  keywords,
  canonical,
  robots,
  ogImage,
  ogSiteName,
  schemaCode,
}: {
  title: string;
  description: string;
  keywords?: string;
  canonical: string;
  robots?: string;
  ogImage?: string;
  ogSiteName?: string;
  schemaCode?: {
    og_site_name?: string;
    og_image?: string;
    og_image_width?: number;
    og_image_height?: number;
    twitter_card?: string;
    twitter_site_name?: string;
    fb_pages?: string;
    og_locale?: string;
    og_type?: string;
    theme_color?: string;
    author?: string;
    og_image_alt?: string;
  };
}): Metadata {
  const canonicalUrl = getCanonicalUrl(canonical);
  const cleanTitle = decodeEntities(title);
  const cleanDescription = decodeEntities(description);
  const cleanKeywords = keywords ? decodeEntities(keywords) : undefined;
  const image = toS3Url(ogImage || schemaCode?.og_image || site.seo.ogImage || "") || undefined;
  const imageType = image
    ? image.toLowerCase().endsWith(".png")
      ? "image/png"
      : image.toLowerCase().endsWith(".webp")
        ? "image/webp"
        : image.toLowerCase().endsWith(".gif")
          ? "image/gif"
          : "image/jpeg"
    : undefined;
  const imageWidth = schemaCode?.og_image_width || 1200;
  const imageHeight = schemaCode?.og_image_height || 628;
  const siteName = ogSiteName || schemaCode?.og_site_name || site.seo.ogSiteName;
  const twitterHandle = schemaCode?.twitter_site_name || site.seo.twitterHandle || undefined;
  const twitterCard = (schemaCode?.twitter_card || "summary_large_image") as "summary_large_image" | "summary";
  const ogLocale = schemaCode?.og_locale || "en_US";
  const ogType = (schemaCode?.og_type || "website") as "website" | "article";
  const author = schemaCode?.author || undefined;
  const ogImageAlt = schemaCode?.og_image_alt || undefined;

  return {
    title: cleanTitle,
    description: cleanDescription,
    keywords: cleanKeywords,
    robots: robots || "index, follow, max-image-preview:large",
    ...(author ? { authors: [{ name: author }] } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      locale: ogLocale,
      title: cleanTitle,
      description: cleanDescription,
      url: canonicalUrl,
      siteName,
      type: ogType,
      ...(image
        ? {
            images: [
              {
                url: image,
                secureUrl: image,
                width: imageWidth,
                height: imageHeight,
                type: imageType,
                ...(ogImageAlt ? { alt: ogImageAlt } : {}),
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: twitterCard,
      title: cleanTitle,
      description: cleanDescription,
      ...(twitterHandle ? { site: twitterHandle, creator: twitterHandle } : {}),
      ...(image ? { images: [image] } : {}),
    },
    other: {
      "twitter:url": canonicalUrl,
    },
  };
}

export const DEFAULT_META = {
  title: site.seo.title,
  description: site.seo.description,
  keywords: site.seo.keywords,
};

/**
 * Build metadata from CMS information-pages entry by page_url.
 * Falls back to provided defaults when the entry/meta fields are missing.
 */
export async function buildPageMetadata({
  pageUrl,
  canonical,
  fallbackTitle,
  fallbackDescription,
  fallbackKeywords,
}: {
  pageUrl: string;
  canonical: string;
  fallbackTitle: string;
  fallbackDescription: string;
  fallbackKeywords?: string;
}): Promise<Metadata> {
  const { getInformationPages, getConferenceData } = await import("@/lib/cms");
  const [data, conf] = await Promise.all([
    getInformationPages().catch(() => null),
    getConferenceData().catch(() => null),
  ]);
  const confName = conf?.shortname || site.siteName;
  const page = data?.pages?.find((p) => p.page_url === pageUrl);

  return buildMetadata({
    title: page?.meta_title || `${fallbackTitle} | ${confName}`,
    description: page?.meta_description || fallbackDescription,
    keywords: page?.meta_keywords || fallbackKeywords,
    canonical,
    schemaCode: conf?.schema_code,
  });
}

/**
 * Build JSON-LD structured data for inner pages.
 * Returns a JSON string for use in <script type="application/ld+json">.
 */
export function buildPageJsonLd({
  pathname,
  title,
  breadcrumbTitle,
  confYear,
  parentBreadcrumb,
  grandparentBreadcrumb,
  ogImage,
  ogImageAlt,
}: {
  pathname: string;
  title: string;
  breadcrumbTitle?: string;
  confYear?: string;
  /** Optional parent breadcrumb for 3-level pages (e.g. Scientific Sessions → Session Detail) */
  parentBreadcrumb?: { name: string; pathname: string };
  /** Optional grandparent breadcrumb for 4-level pages (e.g. Scientific Program → Year → Abstract) */
  grandparentBreadcrumb?: { name: string; pathname: string };
  ogImage?: string;
  ogImageAlt?: string;
}): string {
  const pageUrl = getCanonicalUrl(pathname);
  const baseUrl = SITE_URL;
  const yearSuffix = confYear ? `-${confYear}` : "";

  const breadcrumbItems: object[] = [
    {
      "@type": "ListItem",
      position: 1,
      name: "Home",
      item: `${baseUrl}/`,
    },
  ];

  if (grandparentBreadcrumb && parentBreadcrumb) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 2,
      name: grandparentBreadcrumb.name,
      item: getCanonicalUrl(grandparentBreadcrumb.pathname),
    });
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 3,
      name: parentBreadcrumb.name,
      item: getCanonicalUrl(parentBreadcrumb.pathname),
    });
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 4,
      name: breadcrumbTitle || title,
      item: pageUrl,
    });
  } else if (parentBreadcrumb) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 2,
      name: parentBreadcrumb.name,
      item: getCanonicalUrl(parentBreadcrumb.pathname),
    });
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 3,
      name: breadcrumbTitle || title,
      item: pageUrl,
    });
  } else {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 2,
      name: breadcrumbTitle || title,
      item: pageUrl,
    });
  }

  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        isPartOf: { "@id": `${baseUrl}/#website` },
        publisher: { "@id": CANONICAL_ORG_ID },
        breadcrumb: { "@id": `${pageUrl}#bread` },
        about: { "@id": `${baseUrl}/#event${yearSuffix}` },
        ...(ogImage ? {
          primaryImageOfPage: {
            "@type": "ImageObject",
            url: ogImage,
            width: 1200,
            height: 628,
            ...(ogImageAlt ? { caption: ogImageAlt } : {}),
          },
        } : {}),
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#bread`,
        itemListElement: breadcrumbItems,
      },
    ],
  });
}
