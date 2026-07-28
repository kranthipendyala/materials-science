import type { NextConfig } from "next";
import { readFileSync } from "fs";
import { join } from "path";

type S3UrlMapEntry = { file: string; old_url: string; new_url: string };

// Load the old-site → S3 PDF migration map and turn each entry into a permanent
// (308) redirect from the old on-site path to the new S3 URL. `old_url`'s
// pathname already includes the /materials-science basePath (the real old URL),
// so set `basePath: false` to use it verbatim — otherwise Next would prepend the
// basePath again and produce /materials-science/materials-science/...
function loadS3Redirects() {
  try {
    const raw = readFileSync(join(process.cwd(), "data", "s3_url_map.json"), "utf8");
    const map: S3UrlMapEntry[] = JSON.parse(raw);
    return map.map((entry) => ({
      source: new URL(entry.old_url).pathname,
      destination: entry.new_url,
      basePath: false as const,
      permanent: true,
    }));
  } catch {
    return [];
  }
}

// Report-only CSP. Browsers log violations to the console (and to
// `report-uri` if configured) but do NOT block resources. This lets us tune
// the allowlist before flipping to enforcing — Stripe, PayPal, GA, jsdelivr,
// Google Maps iframe, and the CMS API all need to be vetted first.
const cspReportOnly = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://fonts.googleapis.com https://cdn.jsdelivr.net https://www.googletagmanager.com https://www.google-analytics.com https://js.stripe.com https://www.paypal.com https://www.paypalobjects.com https://s2.mylivechat.com https://mylivechat.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://magnus-group.s3.amazonaws.com https://www.google-analytics.com https://img.youtube.com",
  "connect-src 'self' https://www.google-analytics.com https://api.stripe.com https://www.paypal.com",
  "frame-src 'self' https://www.google.com https://js.stripe.com https://www.paypal.com https://www.youtube.com",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  basePath: '/materials-science',
  assetPrefix: '/materials-science',
  // Don't advertise the framework (removes the x-powered-by: Next.js response header).
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  trailingSlash: false,
  // Disable Next's automatic slash normalization so we can enforce the /dental
  // pattern explicitly in redirects() below: homepage keeps the slash, inner
  // pages drop it. (Automatic handling can't special-case the root.)
  skipTrailingSlashRedirect: true,
  async redirects() {
    // Legacy PHP URLs from the old materials-science site → current routes.
    // EXACT sources only (no patterns) so they can never shadow a live dynamic
    // route. Sources/destinations are basePath-relative — Next auto-applies the
    // /materials-science prefix, so `/register.php` matches the real
    // /materials-science/register.php and `/register` → /materials-science/register.
    // Dead in-tree slugs (speakers/sessions/program/gallery) are handled by the
    // page-level permanentRedirect()s, not here. 2027 = current upcoming edition.
    const legacy = [
      { source: "/index.php", destination: "/", permanent: true },
      { source: "/home.php", destination: "/", permanent: true },
      { source: "/home", destination: "/", permanent: true },
      { source: "/register.php", destination: "/register", permanent: true },
      { source: "/abstract-submission.php", destination: "/submit-abstract", permanent: true },
      { source: "/about.php", destination: "/about/about-organizer", permanent: true },
      { source: "/contact.php", destination: "/contact", permanent: true },
      { source: "/program.php", destination: "/program/scientific-program", permanent: true },
      { source: "/scientific-committee.php", destination: "/scientific-committee/2027", permanent: true },
      { source: "/speakers.php", destination: "/speakers/2027", permanent: true },
      { source: "/venue.php", destination: "/information/venue", permanent: true },
      { source: "/accommodation.php", destination: "/information/accommodation", permanent: true },
      { source: "/faq.php", destination: "/information/faq", permanent: true },
      { source: "/important-dates.php", destination: "/information/important-dates", permanent: true },
      { source: "/guidelines.php", destination: "/information/guidelines", permanent: true },
      { source: "/conference-brochure.php", destination: "/information/conference-brochure", permanent: true },
      { source: "/past-events.php", destination: "/about/past-events", permanent: true },
      { source: "/testimonials.php", destination: "/about/testimonials-reviews", permanent: true },

      // GSC-confirmed 404s that have a real equivalent. EXACT sources only
      // (basePath-relative — Next adds /materials-science) so they can't shadow
      // a live route. NOT catch-alls: dead program/session/speaker slugs are
      // already handled by the page-level permanentRedirect()s, and a
      // /program/.../:slug pattern here would also redirect LIVE pages.
      { source: "/accreditation", destination: "/cpd-accreditation", permanent: true },
      // Truncated session slug from GSC → the correct full session page (it
      // otherwise falls through to the generic sessions-landing redirect).
      { source: "/program/scientific-sessions/materials-for-agricultur", destination: "/program/scientific-sessions/materials-for-agriculture", permanent: true },
      // Dead legacy sections with no direct equivalent → nearest live page.
      // Both the bare slug and the /information/ variant are covered.
      { source: "/general-information", destination: "/contact", permanent: true },
      { source: "/information/general-information", destination: "/contact", permanent: true },
      { source: "/sponsors-exhibitors", destination: "/register", permanent: true },
      { source: "/information/sponsors-exhibitors", destination: "/register", permanent: true },

      // Duplicated-basePath bug: /materials-science/materials-science/* →
      // /materials-science/*. Sources are basePath-relative (Next strips the
      // real /materials-science before matching), so the internal source
      // "/materials-science/:path*" matches the real doubled path and the
      // destination "/:path*" re-adds the single prefix. No live route lives
      // under an internal /materials-science/* path, so this can't shadow one.
      { source: "/materials-science/:path*", destination: "/:path*", permanent: true },
      // One-off retired/renamed pages (basePath-relative exact sources).
      { source: "/about", destination: "/about/about-organizer", permanent: true },
      { source: "/information/welcome-message", destination: "/", permanent: true },
      { source: "/100678366", destination: "/", permanent: true },

      // GSC "Not found (404)" — section roots with no page of their own. Both are
      // single-segment paths, so without these they fall through to the /[year]
      // route and 404 via past-events' notFound() guard.
      { source: "/information", destination: "/information/faq", permanent: true },
      { source: "/signupforupdates", destination: "/information/faq", permanent: true },

      // GSC 404: the tentative programme PDF was never migrated to S3 (no
      // equivalent object exists), so send it to the live programme page rather
      // than to a file. Kept here instead of data/s3_url_map.json because that
      // map is for S3 destinations only.
      { source: "/uploads/pdfs/tentative-program.pdf", destination: "/program/scientific-program", permanent: true },

      // ── Retired gallery album scheme ──
      // Old URLs were /gallery/<event-slug>/<photo-id> (two segments); the site
      // now uses /gallery/<year>. The slug embeds the edition year, so pull it out
      // and land on that year's album where one exists. Two segments under
      // /gallery shadows nothing live: /gallery is a page and /gallery/[year] is
      // a single segment, so these can never intercept a working route.
      // [^/]* (not .*) keeps each pattern inside one path segment.
      { source: "/gallery/:slug([^/]*-2024-[^/]*)/:id", destination: "/gallery/2024", permanent: true },
      { source: "/gallery/:slug([^/]*-2025-[^/]*)/:id", destination: "/gallery/2025", permanent: true },
      { source: "/gallery/:slug([^/]*-2026-[^/]*)/:id", destination: "/gallery/2026", permanent: true },
      // Everything else — merged-brand slugs (pharmaceutics-conference-2018-*,
      // world-nanotechnology-conference-dubai-uae) and any year with no album →
      // the gallery index, which lists the years that do have one. MUST stay last:
      // path-to-regexp takes the first match, so the year rules above would never
      // fire if this came first.
      { source: "/gallery/:slug/:id", destination: "/gallery", permanent: true },
    ];
    return [
      {
        // Canonical: real visitors who land on the raw *.vercel.app host get
        // 308'd to magnusconferences.com/materials-science. The Cloudflare
        // Worker is exempt because it stamps x-proxy-secret (matched by
        // presence) — without the exemption the proxied path infinite-loops.
        // Lives here (not Edge middleware) so it also catches the prerendered
        // root served from the CDN cache, which middleware would skip.
        source: "/:path*",
        has: [{ type: "host", value: "materials-science.vercel.app" }],
        missing: [{ type: "header", key: "x-proxy-secret" }],
        destination: "https://magnusconferences.com/materials-science/:path*",
        permanent: true, // 308
      },
      // ── /dental trailing-slash pattern ──
      // Inner pages drop the slash: /x/ → /x. ":path+" requires ≥1 segment, so
      // the homepage root (/materials-science/) is exempt and keeps its slash.
      // The homepage's no-slash→slash redirect is done in the Cloudflare Worker
      // (exact path match): a Next rule for "/materials-science" also matches
      // "/materials-science/" (path-to-regexp is non-strict) and loops.
      { source: "/:path+/", destination: "/:path+", permanent: true },
      ...legacy,
      ...loadS3Redirects(), // old /uploads/past-events/*.pdf → S3 (data/s3_url_map.json)
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*", // matches the basePath root too; "/(.*)" misses the bare /materials-science homepage
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Content-Security-Policy-Report-Only", value: cspReportOnly },
        ],
      },
      {
        // Keep the raw *.vercel.app host out of Google's index (the canonical
        // URL is the magnusconferences.com/materials-science one). Only fires
        // on DIRECT hits to the Vercel host. The Cloudflare Worker proxies
        // public traffic to this same vercel.app origin, so without the
        // x-proxy-secret exemption the noindex would ALSO be stamped on the
        // public canonical URL and passed back to Google (which is exactly what
        // GSC reported). Same exemption the canonical redirect above uses.
        source: "/:path*", // matches the basePath root too; "/(.*)" misses the bare /materials-science homepage
        has: [{ type: "host", value: "materials-science.vercel.app" }],
        missing: [{ type: "header", key: "x-proxy-secret" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
