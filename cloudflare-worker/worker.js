// One Cloudflare Worker for ALL subfolder conferences on magnusconferences.com.
//
// Each conference is a Next.js app on Vercel served at a sub-path of the live
// domain (e.g. /materials-science/...). This Worker intercepts those sub-paths
// at Cloudflare's edge and proxies them to the right Vercel deployment, while
// every other path on the domain still flows to the cPanel origin untouched.
//
// To add a conference:
//   1. Add one line to TARGETS below: "<slug>": "<project>.vercel.app"
//   2. Add a Cloudflare route:        magnusconferences.com/<slug>*  → this Worker
//      (wrangler.toml `routes`, or dashboard → Worker → Domains & Routes)
//   3. Deploy:  npx wrangler deploy
//
// The PROXY_SECRET is a Worker binding (see wrangler.toml / `wrangler secret`),
// NOT hardcoded — so the real token never lives in the repo. The app's
// canonical redirect exempts the Worker by the *presence* of this header, so
// any non-empty value works; rotate it freely.

const TARGETS = {
  "test-site":         "test-next-two-murex.vercel.app",
  "materials-science": "materials-science.vercel.app",
  // one line per conference as you cut each over
};

const CANONICAL_HOST = "magnusconferences.com";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const slug = url.pathname.split("/")[1];       // first path segment
    const target = TARGETS[slug];
    if (!target) return fetch(request);            // safety: fall through to cPanel origin

    const upstream = new URL(url);
    upstream.protocol = "https:";
    upstream.hostname = target;
    upstream.port = "";

    // Copy headers, drop Host so fetch sets it to the Vercel hostname (valid config).
    const headers = new Headers(request.headers);
    headers.delete("host");
    headers.set("x-proxy-secret", env.PROXY_SECRET || ""); // exempts the app's canonical redirect (presence-matched)
    headers.set("x-forwarded-host", CANONICAL_HOST);       // informational; app canonical comes from hardcoded SITE_URL
    headers.set("x-forwarded-proto", "https");

    const isStatic = url.pathname.startsWith(`/${slug}/_next/static/`);

    let resp;
    try {
      resp = await fetch(upstream.toString(), {
        method: request.method,
        headers,
        body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
        redirect: "manual",
        // Immutable hashed assets: cache hard at the edge to cut Vercel egress.
        cf: isStatic ? { cacheEverything: true, cacheTtl: 31536000 } : undefined,
      });
    } catch {
      return new Response("Upstream unavailable", { status: 502 });
    }

    // Rewrite any absolute redirect on the Vercel host back to the canonical host.
    const outHeaders = new Headers(resp.headers);
    const loc = outHeaders.get("location");
    if (loc) {
      outHeaders.set("location", loc.replaceAll(`https://${target}`, `https://${CANONICAL_HOST}`));
    }

    return new Response(resp.body, {
      status: resp.status,
      statusText: resp.statusText,
      headers: outHeaders,
    });
  },
};
