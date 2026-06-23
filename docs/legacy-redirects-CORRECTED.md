# Legacy 404 → 301/308 Redirects — materials-science

> Adapted from the nursing reference (`nursing/docs/legacy-redirects-CORRECTED.md`).
> Two layers: **page-level** conditional redirects for dead in-tree slugs, and
> **config** redirects in `next.config.ts` for legacy `.php` URLs. basePath
> (`/materials-science`) is auto-applied by Next to every source/destination.

---

## 1. Page-level redirects (dead dynamic slugs) — IMPLEMENTED

A slug that exists in a live route tree but was **pruned from the CMS** (old
speaker, removed talk, deleted session, emptied gallery) now issues a **308 to
its live parent listing** instead of `notFound()`/soft-404. Conditional at the
CMS-lookup-failure boundary, so **live slugs are never touched** — a pattern
catch-all in config would shadow them, which is why these live in the pages.

| Route | Dead slug → |
|---|---|
| `app/speaker/[slug]` (via `speakers-profile`) | `/speakers` |
| `app/program/scientific-program/[year]/[slug]` | `/program/scientific-program/${year}` if a valid edition, else `/program/scientific-program` |
| `app/program/scientific-sessions/[slug]` (via `sessions-details`) | `/program/scientific-sessions` |
| `app/gallery/[year]` (no photos) | `/about/past-events` |

All use `permanentRedirect()` from `next/navigation`.

## 2. Legacy `.php` config redirects — IMPLEMENTED (`next.config.ts` `redirects()`)

EXACT sources only, so they cannot shadow a live dynamic route. Merged with the
canonical `*.vercel.app` → magnus redirect (kept). Every destination verified to
be a real route in this repo. `2027` = current upcoming edition (`content/site.ts`).

```
/index.php                → /
/register.php             → /register
/abstract-submission.php  → /submit-abstract
/about.php                → /about/about-organizer
/contact.php              → /contact
/program.php              → /program/scientific-program
/scientific-committee.php → /scientific-committee/2027
/speakers.php             → /speakers/2027
/venue.php                → /information/venue
/accommodation.php        → /information/accommodation
/faq.php                  → /information/faq
/important-dates.php      → /information/important-dates
/guidelines.php           → /information/guidelines
/conference-brochure.php  → /information/conference-brochure
/past-events.php          → /about/past-events
/testimonials.php         → /about/testimonials-reviews
```

## 2b. PDF → S3 redirects — IMPLEMENTED

Ported nursing's `loadS3Redirects()` into `next.config.ts` (verbatim) + created
`data/s3_url_map.json` (12 entries: program + book PDFs, 2021–2026). Each maps
the old on-site PDF path → its `magnus-group.s3.amazonaws.com/materials/...` URL.
`old_url` is the real full path including the subfolder
(`/materials-science/uploads/past-events/<file>`), so the mapped redirects set
`basePath: false` to use it verbatim (otherwise Next would double the basePath).
Merged into `redirects()` after the canonical + `.php` rules.

> **VERIFY:** old upload dir assumed to be `/uploads/past-events/` (nursing's
> convention; materials uses `/uploads/...` per `content/pages/home.ts`). If the
> live old PDFs were under a different folder, only the `old_url` paths in
> `s3_url_map.json` need editing — destinations stay.

## 3. Still needed — materials-science-specific data (NOT applied)

These were nursing's own and cannot be copied verbatim — they need
materials-science's data:

- [ ] **Conference homepage `.php` slug.** nursing had `nursing-conference.php → /`.
      Confirm the materials-science equivalent (e.g. `materials-science.php` /
      `materials-science-conference.php`) and add `→ /`.
- [ ] **Per-speaker exact-source map (§3d in nursing).** Generate
      `{ source: '/speaker/<old-slug>', destination: '/speakers/<edition-year>' }`
      from the GSC "Not found (404)" export + the old CI3/MySQL speaker→edition
      map, so a 2022 speaker lands on `/speakers/2022` instead of the generic
      index. The §1 page guard already mops up anything not in this map.
- [ ] **Oddball legacy URLs.** Confirm whether materials-science ever served
      paths like `/delegate-group-registration`, `/general-information`,
      `/sponsors-exhibitors`; add exact-source rules only for ones that existed.

## 4. Verify after deploy
- Hit a known-dead GSC slug for each tree → confirm 308 to the parent listing.
- Hit each `.php` above → confirm 308 to the mapped route.
- Click a **live** speaker / talk / session / gallery → must still `200` (the
  page guards never fire for live content).
- GSC: resubmit sitemap, Validate Fix on *Not found (404)*.
