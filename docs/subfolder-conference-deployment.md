# Subfolder Conference Deployment + Cloudflare Worker — Reference

How a Magnus conference is served at `magnusconferences.com/<slug>/` on Vercel via
the shared Cloudflare Worker, and how to deploy/extend it **without drift**.
`materials-science` is the reference implementation; the same steps apply to every
new conference (`/dental`, `/pharma`, …). See also the root planning docs
(`migration-architecture.md`, `materials-science-migration-runbook.md`).

---

## ⚠️ Source of truth (read first)

- **The deployed Worker = `cloudflare-worker/worker.js`** (the shared
  `magnus-subfolder-proxy`). `wrangler.toml` has `main = "worker.js"` and the
  per-slug routes. `npx wrangler deploy` ships **this** file.
- **The live Worker was hand-edited in the Cloudflare dashboard during cutover**,
  so production can drift from the repo. **Always reconcile by deploying
  `worker.js`** — never hand-edit in the dashboard as the permanent copy.
- `cloudflare-worker/materials-science-worker.js` is **reference only — do NOT
  deploy it.** (Single-TARGET illustration; the shared `worker.js` is canonical.)

**Every change is one of two deploys — know which:**

| Change | Deploy | How |
|---|---|---|
| App code (pages, redirects, canonicals, S3 map, headers…) | **Vercel** | push to `main` → auto-deploy |
| Worker code (TARGETS, routes, homepage redirect) | **Cloudflare** | `cd cloudflare-worker && npx wrangler deploy` |

A Vercel deploy does **not** update the Worker, and vice-versa. The homepage
no-slash→slash redirect lives in the **Worker** — if it silently disappears after
a deploy, a stale dashboard version was shipped; re-run `npx wrangler deploy`.

---

## Architecture (recap)

`magnusconferences.com` is Cloudflare-fronted. One shared Worker intercepts
`/<slug>*` at the edge and proxies to that slug's `<slug>.vercel.app` deployment;
every other path falls through to the cPanel origin. Each conference =
**one Vercel project + one `TARGETS` entry + one CF route**. No DNS changes, ever.

```
Browser → Cloudflare edge
  ├─ /<slug>*  → Worker → fetch <slug>.vercel.app/<slug>/...  (Vercel, basePath /<slug>)
  └─ everything else → cPanel/PHP origin
```

---

## Add a new conference `<slug>` (checklist)

**1. App repo** (template from this one):
- `next.config.ts`: `basePath: '/<slug>'`, `assetPrefix: '/<slug>'`.
- `lib/seo.ts`: `SITE_URL = https://magnusconferences.com/<slug>` (hardcoded, not env).
- Canonical/sitemap/robots use `SITE_URL`; homepage canonical not CMS-overridable.
- Remove the `proxy.ts` access gate if launching public.
- Security headers `source: "/:path*"` (NOT `/(.*)` — that misses the bare
  `/<slug>` homepage). `poweredByHeader: false`.

**2. Vercel**:
- New project from the repo; production Deployment Protection **open**.
- Env `NEXT_PUBLIC_SITE_URL = https://magnusconferences.com/<slug>`.
- **Do NOT** attach the apex domain. Note the `<slug>.vercel.app` host.

**3. Worker** (`cloudflare-worker/`):
- `worker.js`: add `"<slug>": "<slug>.vercel.app"` to `TARGETS`.
- If the homepage keeps a trailing slash (/dental pattern), add `<slug>` to
  `HOMEPAGE_TRAILING_SLASH`.
- `wrangler.toml`: add `{ pattern = "magnusconferences.com/<slug>*", zone_name = "magnusconferences.com" }`.
- One-time: `npx wrangler secret put PROXY_SECRET`.
- `npx wrangler deploy`.

**4. Verify** (see below).

---

## Migration delta — what an existing conference app is missing

Most conference repos predate the subfolder hardening (the `dental` repo is the
reference "before" state: Next 14, `next.config.js`, `middleware.ts`,
`output: 'standalone'`, **no basePath**, `SITE_URL = env || localhost`, no
redirects/worker/S3). `materials-science` is the "after" reference. When
migrating an existing app, work this gap list — each item links the
materials-science file to copy the pattern from.

| Area | Fresh/old app (e.g. dental) | Required (ref: materials-science) |
|---|---|---|
| Config file | `next.config.js` (JS), `output: 'standalone'` | `next.config.ts`; **drop `output: 'standalone'`** (not needed on Vercel) |
| Next version | 14.x, `middleware.ts` | 16.x → middleware convention is **`proxy.ts`** (`export function proxy`) |
| **basePath** | none (serves at root) | `basePath` + `assetPrefix` = `/<slug>` — **mandatory** (the Worker fetches `/<slug>/*`) |
| Canonical base | `SITE_URL = env \|\| localhost` | **hardcode** `SITE_URL` in `lib/seo.ts`; homepage canonical not CMS/env-derived |
| Security headers | `source: '/(.*)'` (OK only without basePath) | `source: '/:path*'` — `/(.*)` + basePath **misses the bare `/<slug>` homepage** |
| `x-powered-by` | exposed | `poweredByHeader: false` |
| Trailing slash | `trailingSlash: false` only | + `skipTrailingSlashRedirect` + Worker homepage redirect + Next inner-strip (the /dental pattern below) |
| Legacy redirects | none | `redirects()`: `.php` map, `loadS3Redirects()` (+ `data/s3_url_map.json`, `basePath:false`), GSC exact redirects |
| Dead-slug handling | `notFound()` | page-level `permanentRedirect()` to parent listing (speaker/program/session/gallery) |
| Nav `toRelativePath` | **already strips basePath** in dental | confirm it strips basePath (materials had to add this — doubled `/<slug>/<slug>/…` 404s otherwise) |
| 2MB CMS cache | full payload | `?view=list` + by-slug helpers (`getCmsSpeaker`/`getScientificSession`/`getProgramBySlug`) so detail pages fetch ~5KB not ~2.3MB |
| `not-found.tsx` | basic | `robots: noindex`; links via `withBase()` (raw `<a href="/">` hits the cPanel domain root) |
| Worker / routes / S3 / docs | none | `cloudflare-worker/`, route per slug, `data/s3_url_map.json`, this `docs/` |

> Note the security-headers item: `/(.*)` works on a root app (dental) because
> there's no basePath, but the moment you add `basePath: '/<slug>'` it compiles to
> `/<slug>/(.*)` and the bare `/<slug>` homepage gets **no** headers. Always use
> `/:path*` once basePath is set.

---

## /dental trailing-slash pattern (per conference)

Target: **homepage keeps the slash, inner pages drop it**, both 301/308-enforced.

| URL | Result | Where |
|---|---|---|
| `/<slug>` | 301 → `/<slug>/` | **Worker** (exact `url.pathname === '/<slug>'`) |
| `/<slug>/` | 200, canonical = slash | — |
| `/<slug>/x/` | 308 → `/<slug>/x` | **Next** `redirects()` `{ source: '/:path+/' }` |
| `/<slug>/x` | 200, canonical = no-slash | — |

**Why split across Worker + Next:** Next's `trailingSlash` is global and can't
special-case the root. A Next rule for `/<slug>` also matches `/<slug>/`
(path-to-regexp is non-strict) → self-redirect loop. The Worker does the homepage
redirect with an **exact** path match (no loop); Next handles inner-page
slash-stripping. `next.config.ts` keeps `skipTrailingSlashRedirect: true` so Next
doesn't strip the homepage slash back. Canonical: `getCanonicalUrl('/')` returns
`SITE_URL + '/'` (slash) for the home, no-slash for inner pages.

---

## Pre-deploy checklist (Worker)

Before `npx wrangler deploy`, confirm `worker.js` still has:
- [ ] the homepage redirect (`HOMEPAGE_TRAILING_SLASH` + exact `/<slug>` match);
- [ ] the `Location` rewrite uses **`replaceAll`** (not `replace` — `replace`
      only fixes the first occurrence; the standalone file's old typo);
- [ ] `x-proxy-secret` set from `env.PROXY_SECRET` (encrypted secret, not hardcoded);
- [ ] each slug's `TARGETS` host is the real `<slug>.vercel.app`.

---

## Post-deploy verification

```bash
# Homepage trailing-slash (Worker):
curl -sI https://magnusconferences.com/<slug>            # 301 → /<slug>/
curl -sI https://magnusconferences.com/<slug>/           # 200, x-vercel-id present
# Inner-page slash-strip (Next):
curl -sI https://magnusconferences.com/<slug>/register/  # 308 → /<slug>/register
curl -sI https://magnusconferences.com/<slug>/register   # 200
# Served by Vercel through the Worker (trust x-vercel-id, NOT Server header):
curl -sI https://magnusconferences.com/<slug>/speakers | grep -i x-vercel-id
# A PDF→S3 redirect (if data/s3_url_map.json has entries):
curl -sI "https://magnusconferences.com/<slug>/uploads/.../file.pdf"  # 308 → S3
```

---

## Gotchas

- **basePath doubling.** Redirect `source`/`destination` are basePath-relative —
  Next auto-adds `/<slug>`. Writing `/<slug>/...` in a rule doubles it
  (`/<slug>/<slug>/...`). The `s3_url_map.json` `old_url` is the exception: it
  includes the full `/<slug>/...` path and `loadS3Redirects` sets
  `basePath: false` so it matches verbatim.
- **`x-vercel-id`, not `Server:`.** Cloudflare rewrites `Server` to `cloudflare`
  on egress; `x-vercel-id` is the reliable "came from Vercel" signal.
- **`PROXY_SECRET` is presence-matched.** The app's canonical redirect exempts the
  Worker by the *presence* of `x-proxy-secret`, so any non-empty value works;
  rotate freely. Never commit the real value.
- **Don't deploy `materials-science-worker.js`.** Reference only.

---

## Rollback (per slug, instant)

Remove that slug's route line from `wrangler.toml` → `npx wrangler deploy`. That
path falls back to cPanel immediately; other conferences untouched. No DNS change.
Full teardown: `npx wrangler delete`.
