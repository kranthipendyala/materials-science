import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import ProgramTabs from '@/components/ProgramTabs';
import Sidebar from '@/components/Sidebar';
import {
  getCmsSpeakers,
  getConferenceData,
  getConfShortName,
  getPageMeta,
  toSpeakerPhoto,
  toSlug,
  decodeHtmlEntities,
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

  const [speakersData, confData] = await Promise.all([
    getCmsSpeakers().catch(() => null),
    getConferenceData().catch(() => null),
  ]);

  // 404 only if the requested year isn't a known conference edition
  const validYears = new Set((confData?.conferences ?? []).map((c) => String(c.conf_year)));
  if (!validYears.has(String(year))) notFound();

  const edition = confData?.conferences?.find((c) => c.conf_year === year);
  const isLatest = edition?.is_latest === true;
  const startDate = parseDMY(edition?.start_dt);

  const getDayDate = (dayNum: number): string => {
    if (!startDate || isNaN(startDate.getTime())) return '';
    const d = new Date(startDate);
    d.setDate(d.getDate() + dayNum - 1);
    return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  };

  // Emit one row per active program_edition for this year (a speaker may have multiple,
  // e.g. presentations on different event days). Sorted by priority within their day.
  const programSpeakers = (speakersData?.speakers ?? [])
    .flatMap((s) =>
      (s.program_editions ?? [])
        .filter((pe) => pe.conf_year === year && pe.status === 1)
        .map((pe) => ({ speaker: s, program: pe }))
    )
    .sort((a, b) => (a.program.priority ?? 0) - (b.program.priority ?? 0));

  // Group by event_day
  const dayMap = new Map<number, typeof programSpeakers>();
  for (const sp of programSpeakers) {
    const day = sp.program.event_day || 1;
    if (!dayMap.has(day)) dayMap.set(day, []);
    dayMap.get(day)!.push(sp);
  }
  const days = Array.from(dayMap.entries()).sort(([a], [b]) => a - b);

  if (days.length === 0 && !isLatest) {
    notFound();
  }

  const tabs = days.map(([dayNum, speakers]) => ({
    dayNum,
    dateLabel: getDayDate(dayNum),
    content: (
      <div className="comments">
        {speakers.map(({ speaker: s, program: pe }, idx) => {
          const speakerSlug = toSlug(s.name);
          const titleSlug = pe.title ? toSlug(pe.title) : null;
          const photo = toSpeakerPhoto(s.photo);
          const designation = [s.affiliation, s.country].filter(Boolean).join(', ');
          const plain = (pe.abstract || '').replace(/<[^>]*>/g, '').trim();
          return (
            <div className="comment border-bottom" key={`${s.speaker_id}-${pe.event_day ?? 0}-${idx}`}>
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
                      <Link href={`/program/scientific-program/${year}/${titleSlug}`} title={decodeHtmlEntities(pe.title)} className="title-link">
                        {decodeHtmlEntities(pe.title)}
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
                {plain && (() => {
                  const decoded = decodeHtmlEntities(plain);
                  const trunc = decoded.length > 270 ? decoded.slice(0, 270) + '....' : decoded;
                  return (
                    <p>
                      {trunc}
                      {titleSlug && (
                        <>
                          {' '}&raquo;{' '}
                          <Link className="red-link" title={pe.title} href={`/program/scientific-program/${year}/${titleSlug}`}>
                            Read More
                          </Link>
                        </>
                      )}
                    </p>
                  );
                })()}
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
    ),
  }));

  return (
    <>
      <PageBanner
        title={`Scientific Program ${year}`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Program', href: '/program/scientific-program' },
          { label: `Scientific Program ${year}` },
        ]}
      />

      <section className="p-t-60 p-b-20 m-t_70">
        <div className="container bg-1 p-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">
              {tabs.length > 0 ? (
                <ProgramTabs tabs={tabs} />
              ) : (
                <div className="text-center p-40">
                  <h3>Scientific Program will be updated soon...</h3>
                </div>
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
