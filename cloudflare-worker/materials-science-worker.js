// ⚠️ REFERENCE ONLY — NOT the deployed Worker.
// The Worker that runs in production is `worker.js` (the shared multi-slug
// `magnus-subfolder-proxy`, see wrangler.toml `main = "worker.js"`). Deploy with
// `npx wrangler deploy`, which uses worker.js — do NOT paste this file into the
// Cloudflare dashboard. Kept only as a minimal single-TARGET illustration.
//
// Standalone Cloudflare Worker for magnusconferences.com/materials-science*.
//
// Same shape as the proven test-site Worker — single TARGET, one route.
// Intercepts /materials-science* at Cloudflare's edge and proxies to the
// materials-science Vercel deployment; every other path on the domain still
// flows to the cPanel origin untouched.
//
// Deploy (dashboard): Workers & Pages → Create Worker → paste → Deploy.
//   Route: Worker → Settings → Domains & Routes → Add route →
//          magnusconferences.com/materials-science*
//
// Order: merge the gate-removal to `main` (so the app is public) BEFORE adding
// the route, or the public URL shows the gated /403 page.
//
// Rollback: delete the route (or the Worker) → /materials-science falls back to
// cPanel instantly. No DNS change.

export default {
  async fetch(request) {
    const TARGET = "materials-science.vercel.app";
    const incoming = new URL(request.url);

    // /dental pattern: the homepage keeps a trailing slash. EXACT match on the
    // bare /materials-science (no trailing slash) → /materials-science/ so the
    // slash form is untouched (no self-redirect loop).
    if (incoming.pathname === "/materials-science") {
      const to = new URL(incoming);
      to.pathname = "/materials-science/";
      return Response.redirect(to.toString(), 301);
    }

    const upstream = new URL(request.url);
    upstream.protocol = "https:";
    upstream.hostname = TARGET;
    upstream.port = "";

    // Drop Host so fetch sets it to the Vercel hostname (valid config).
    const headers = new Headers(request.headers);
    headers.delete("host");
    // Exempts the app's canonical redirect (matched by presence, not value).
    headers.set("x-proxy-secret", "64f25697615379f0d231f587f1c999418780e728e298274eb59a9a609a86b35d");

    const resp = await fetch(upstream.toString(), {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
      redirect: "manual",
    });

    // Rewrite any absolute redirect on the Vercel host back to our own host.
    const outHeaders = new Headers(resp.headers);
    const loc = outHeaders.get("location");
    if (loc) {
      outHeaders.set("location", loc.replaceAll(`https://${TARGET}`, `https://${incoming.hostname}`));
    }

    return new Response(resp.body, {
      status: resp.status,
      statusText: resp.statusText,
      headers: outHeaders,
    });
  },
};
