import type { NextConfig } from "next";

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
  images: {
    unoptimized: true,
  },
  trailingSlash: false,
  async redirects() {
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
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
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
        // on the Vercel host, never on the public domain.
        source: "/(.*)",
        has: [{ type: "host", value: "materials-science.vercel.app" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
