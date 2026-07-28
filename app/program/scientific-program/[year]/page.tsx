import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import { permanentRedirect, redirect } from 'next/navigation';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import ProgramTabs from '@/components/ProgramTabs';
import {
  decodeHtmlEntities,
  getCmsSpeakers,
  getConferenceData,
  getConfShortName,
  getPageMeta,
  toSpeakerPhoto,
  toSlug,
} from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ year: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year } = await params;
  const [confName, conf, pageMeta] = await Promise.all([
    getConfShortName(year),
    getConferenceData().catch(() => null),
    getPageMeta(year, 'Program').catch(() => null),
  ]);
  return buildMetadata({
    title: pageMeta?.meta_title || `Scientific Program ${year} | ${confName}`,
    description:
      pageMeta?.meta_description ||
      `View the ${confName} ${year} scientific program with keynote presentations and speaker abstracts.`,
    keywords: pageMeta?.meta_keywords,
    canonical: `/program/scientific-program/${year}`,
    schemaCode: conf?.schema_code,
  });
}

function parseDMY(dateStr: string | undefined | null): Date | null {
  if (!dateStr) return null;
  const [day, month, yr] = dateStr.split('-').map(Number);
  if (!day || !month || !yr) return null;
  return new Date(yr, month - 1, day);
}

export default async function ScientificProgramYearPage({ params }: Props) {
  const { year } = await params;

  const [speakersData, confData, confName] = await Promise.all([
    getCmsSpeakers({ view: 'list' }).catch(() => null),
    getConferenceData().catch(() => null),
    getConfShortName(year),
  ]);

  // Unknown year/slug (e.g. legacy year-less program URLs) → 308 to the
  // program landing instead of 404. Live editions (2023–2027) render as
  // normal; a config-level :slug rule can't do this without also catching
  // the valid /program/scientific-program/<year> pages.
  const validYears = new Set((confData?.conferences ?? []).map((c) => String(c.conf_year)));
  // Guard on validYears.size so a CMS fetch that returns nothing doesn't redirect
  // every (possibly valid) year.
  //
  // A 4-digit year stays TEMPORARY (307) on purpose: 2028 isn't an edition today
  // but will be, and a 308 would be cached by Google and browsers past that point.
  // A non-4-digit segment — the legacy year-less /program/scientific-program/<talk>
  // URLs Search Console reported — can never become a valid year, so it gets a 308.
  if (validYears.size && !validYears.has(String(year))) {
    if (!/^\d{4}$/.test(year)) permanentRedirect('/program/scientific-program');
    redirect('/program/scientific-program');
  }

  const edition = confData?.conferences?.find((c) => c.conf_year === year);
  const startDate = parseDMY(edition?.start_dt);

  const getDayDate = (dayNum: number): string => {
    if (!startDate || isNaN(startDate.getTime())) return '';
    const d = new Date(startDate);
    d.setDate(d.getDate() + dayNum - 1);
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  // Emit one row per active program_edition for this year (a speaker may
  // present on multiple days), sorted by priority. Dedupe on
  // (speaker_id, event_day, title) — the CMS sometimes carries two records
  // for the same talk that differ only in the `presentation` mode (e.g.
  // Virtual vs In-Person), which would render as visible duplicates.
  const programSpeakersAll = (speakersData?.speakers ?? [])
    .flatMap((s) =>
      (s.program_editions ?? [])
        .filter((pe) => pe.conf_year === year && pe.status === 1)
        .map((pe) => ({ speaker: s, program: pe }))
    )
    .sort((a, b) => (a.program.priority ?? 0) - (b.program.priority ?? 0));

  const seen = new Set<string>();
  const programSpeakers = programSpeakersAll.filter(({ speaker: s, program: pe }) => {
    const key = `${s.speaker_id}|${pe.event_day}|${(pe.title || '').trim().toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Group by event_day
  const dayMap = new Map<number, typeof programSpeakers>();
  for (const sp of programSpeakers) {
    const day = sp.program.event_day || 1;
    if (!dayMap.has(day)) dayMap.set(day, []);
    dayMap.get(day)!.push(sp);
  }
  // One tab per conference day. The day count comes from the edition's own
  // start/end dates rather than from the days that happen to have records: the
  // CMS fills the program in a day at a time, so a day with nothing in it yet
  // still has to show up as a tab (with a coming-soon notice). Falls back to
  // the days actually present when the edition can't be resolved.
  const endDate = parseDMY(edition?.end_dt);
  const spanDays =
    startDate && endDate && !isNaN(startDate.getTime()) && !isNaN(endDate.getTime())
      ? Math.round((endDate.getTime() - startDate.getTime()) / 86400000) + 1
      : 0;
  const maxEventDay = programSpeakers.reduce((m, sp) => Math.max(m, sp.program.event_day || 1), 0);
  const dayCount = edition && programSpeakers.length ? Math.max(1, spanDays > 0 ? spanDays : 3, maxEventDay) : 0;
  const days: [number, typeof programSpeakers][] =
    dayCount > 0
      ? Array.from({ length: dayCount }, (_, i) => [i + 1, dayMap.get(i + 1) ?? []])
      : Array.from(dayMap.entries()).sort(([a], [b]) => a - b);

  const tabs = days.map(([dayNum, speakers]) => ({
    dayNum,
    dateLabel: getDayDate(dayNum),
    content: speakers.length ? (
      <div className="comments">
        {speakers.map(({ speaker: s, program: pe }) => {
          const speakerSlug = toSlug(s.name);
          const titleSlug = pe.title ? toSlug(pe.title) : null;
          const photo = toSpeakerPhoto(s.photo);
          const designation = [s.affiliation, s.country].filter(Boolean).join(', ');
          const plain = decodeHtmlEntities((pe.abstract || '').replace(/<[^>]*>/g, ''))
            .replace(/\s+/g, ' ')
            .trim();
          const truncated = plain.length > 270 ? plain.slice(0, 270) + '....' : plain;
          return (
            <div className="comment border-bottom" key={`${s.speaker_id}-${pe.event_day}-${pe.title}`}>
              {photo && (
                <div className="image">
                  <img alt={`${s.name}, Speaker`} title={pe.title || s.name} src={photo} className="avatar" loading="lazy" />
                </div>
              )}
              <div className="text">
                <div className="point">{pe.presentation || 'Presentation'}</div>
                <div className="text_holder">
                  <h5>
                    Title :{' '}
                    {titleSlug ? (
                      <Link href={`/program/scientific-program/${year}/${titleSlug}`} title={pe.title} className="title-link">
                        {pe.title}
                      </Link>
                    ) : (
                      <span className="title-link">Will be Updated Soon....</span>
                    )}
                  </h5>
                </div>
                <h5 className="name">
                  <Link href={`/speaker/${speakerSlug}`} title={s.name}>{s.name}</Link>
                  {designation && <>, <span className="designation"> {designation} </span></>}
                </h5>
                {plain && (
                  <p>
                    {truncated}
                    {titleSlug && (
                      <>
                        {' '}&raquo;{' '}
                        <Link className="red-link" title={pe.title} href={`/program/scientific-program/${year}/${titleSlug}`}>
                          Read More
                        </Link>
                      </>
                    )}
                  </p>
                )}
                <div className="btn-group">
                  <Link className="btn btn-light s-links" title={s.name} href={`/speaker/${speakerSlug}`}>
                    View Profile
                  </Link>
                  {titleSlug && (
                    <Link className="btn btn-light s-links" title={pe.title} href={`/program/scientific-program/${year}/${titleSlug}`}>
                      View Abstract
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    ) : (
      <div className="comments">
        <p style={{ padding: 20 }}>Scientific program for this day is coming soon.</p>
      </div>
    ),
  }));

  const editionShortName = edition?.conference_short_name;
  const title = (editionShortName || [confName, year].filter(Boolean).join(' ')).trim().toUpperCase();

  return (
    <>
      <PageBanner
        title={title}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Program', href: '/program/scientific-program' },
          { label: title },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9 border-left">
              {tabs.length > 0 ? (
                <ProgramTabs tabs={tabs} />
              ) : (
                <div className="alert alert-danger">Scientific program details will be published soon.</div>
              )}
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd
        pathname={`/program/scientific-program/${year}`}
        title={`Scientific Program ${year}`}
        breadcrumbTitle={`Scientific Program ${year}`}
        confYear={year}
        parentBreadcrumb={{ name: 'Scientific Program', pathname: '/program/scientific-program' }}
      />
    </>
  );
}
