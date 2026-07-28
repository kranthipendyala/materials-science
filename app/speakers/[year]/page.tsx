import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import { permanentRedirect, redirect } from 'next/navigation';
import PageBanner from '@/components/PageBanner';
import Link from 'next/link';
import { getCmsSpeakers, getConfShortName, getConferenceData, getPageMeta, toSpeakerPhoto, toSlug, decodeHtmlEntities } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

// No `force-dynamic`: it opts the route out of a prefetchable RSC payload, so
// Link prefetch (`?_rsc=`) 404s on hover even though direct navigation works.
// CMS data stays fresh via the fetch-level ISR (`revalidate`) in cmsFetch.
type Props = { params: Promise<{ year: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year } = await params;
  const [confName, conf, pageMeta] = await Promise.all([
    getConfShortName(year),
    getConferenceData().catch(() => null),
    getPageMeta(year, 'Speakers').catch(() => null),
  ]);
  return buildMetadata({
    title: pageMeta?.meta_title || `Speakers | ${confName}`,
    description:
      pageMeta?.meta_description ||
      `View all speakers at the ${confName} international conference.`,
    keywords: pageMeta?.meta_keywords,
    canonical: `/speakers/${year}`,
    schemaCode: conf?.schema_code,
  });
}

export default async function SpeakersYearPage({ params }: Props) {
  const { year } = await params;
  const [speakersData, shortName, confData] = await Promise.all([
    getCmsSpeakers({ view: 'list' }),
    getConfShortName(year),
    getConferenceData(),
  ]);

  const validYears = new Set((confData?.conferences ?? []).map((c) => String(c.conf_year)));
  // Unknown/malformed year → redirect to the speakers index instead of 404ing.
  // Guard on validYears.size so a CMS fetch that returns nothing doesn't redirect
  // every (possibly valid) year.
  //
  // A 4-digit year stays TEMPORARY (307) on purpose: 2028 isn't an edition today
  // but will be, and a 308 would be cached by Google and browsers past that point.
  // A non-4-digit segment (legacy year-less URLs, stray slugs) can never become a
  // valid year, so it gets a 308 and Google can consolidate it.
  if (validYears.size && !validYears.has(String(year))) {
    if (!/^\d{4}$/.test(year)) permanentRedirect('/speakers');
    redirect('/speakers');
  }

  const speakers = (speakersData?.speakers ?? [])
    .filter(
      (s) =>
        s.is_speaker === true &&
        s.speaker_editions?.some((e) => e.conf_year === year && e.status === 1)
    )
    .sort((a, b) => {
      const ae = a.speaker_editions?.find((e) => e.conf_year === year);
      const be = b.speaker_editions?.find((e) => e.conf_year === year);
      return (ae?.priority ?? 0) - (be?.priority ?? 0);
    });

  const rows: typeof speakers[] = [];
  for (let i = 0; i < speakers.length; i += 3) {
    rows.push(speakers.slice(i, i + 3));
  }

  const editionShortName = confData?.conferences?.find((c) => String(c.conf_year) === String(year))?.conference_short_name;
  // H1 follows the reference pattern: conference name + year + " — Speakers".
  // Strip a leading "<...> Conference on/of " prefix so the full CMS name
  // ("International Conference on Materials Science and Engineering") renders
  // as the subject ("Materials Science and Engineering").
  const fullName = decodeHtmlEntities(confData?.fullname || '').trim() || shortName;
  const subject = fullName.replace(/^.*?\bconference\s+(?:on|of)\s+/i, '').trim() || fullName;
  const heading = `${subject} ${year} — Speakers`.trim();
  // Breadcrumb crumb keeps the edition short name in its stored (title) case,
  // e.g. "Materials 2027" — not uppercased.
  const crumb = (editionShortName?.trim() || [shortName, year].filter(Boolean).join(' ') || 'Speakers').trim();

  return (
    <>
      <PageBanner
        title={heading}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Speakers', href: '/speakers' },
          { label: crumb },
        ]}
      />

      <section className="p-20">
        <div className="container p-t-20">
          {speakers.length > 0 ? (
            rows.map((row, rowIndex) => (
              <div className="row" key={rowIndex}>
                {row.map((s, index) => {
                  const program = s.program_editions?.find((e) => e.conf_year === year && e.status === 1);
                  return (
                    <div className="col-md-4" key={index}>
                      <div className="speakers-box">
                        <div className="icon">
                          <img
                            src={toSpeakerPhoto(s.photo)}
                            title={s.name}
                            alt={`${s.name}, Speaker at Materials Science Conferences`}
                            className="img-responsive"
                          />
                        </div>
                        <div className="titel">
                          <div className="name">
                            <Link href={`/speaker/${toSlug(s.name)}`} title={s.name}>
                              {s.name}
                            </Link>
                          </div>
                          <div className="sub">{[s.affiliation, s.country].filter(Boolean).join(', ')}</div>
                          <p>
                            <strong>Title: </strong>
                            {program?.title ? (
                              <Link href={`/program/scientific-program/${year}/${toSlug(program.title)}`} title={program.title}>
                                {program.title}
                              </Link>
                            ) : (
                              'Will be Updated Soon....'
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          ) : (
            <div className="row SCMembers_all">
              <div className="alert alert-danger">Will be Updated Soon...!</div>
            </div>
          )}
        </div>
      </section>
      <PageJsonLd
        pathname={`/speakers/${year}`}
        title={`Speakers ${year}`}
        breadcrumbTitle={`Speakers ${year}`}
        confYear={year}
        parentBreadcrumb={{ name: 'Speakers', pathname: '/speakers' }}
      />
    </>
  );
}
