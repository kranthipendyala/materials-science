import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import { notFound } from 'next/navigation';
import PageBanner from '@/components/PageBanner';
import Link from 'next/link';
import { getCmsSpeakers, getCurrentEditionYear, getConfShortName, getConferenceData, toSpeakerPhoto, toSlug } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'speakers',
    canonical: '/speakers',
    fallbackTitle: 'Speakers',
    fallbackDescription: 'Meet the distinguished speakers of the Nursing Research Conference.',
  });
}

interface Props {
  params?: Promise<{ year?: string }>;
}

export default async function SpeakersPage({ params }: Props) {
  const resolvedParams = params ? await params : {};
  const [speakersData, latestYear, shortName, confData] = await Promise.all([
    getCmsSpeakers(),
    getCurrentEditionYear(),
    getConfShortName(),
    getConferenceData(),
  ]);
  const year = resolvedParams.year || latestYear;

  // 404 only if the requested year isn't a known conference edition
  if (resolvedParams.year) {
    const validYears = new Set((confData?.conferences ?? []).map((c) => String(c.conf_year)));
    if (!validYears.has(String(resolvedParams.year))) notFound();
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

  const editionShortName = confData?.conferences?.find(c => String(c.conf_year) === String(year))?.conference_short_name;
  const title = (editionShortName || [shortName, year].filter(Boolean).join(' ') || 'NURSING').trim().toUpperCase();

  return (
    <>
      <PageBanner
        title={title}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Speakers', href: '#' },
          { label: title },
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
                            alt={`${s.name}, Speaker at Nursing Conferences`}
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
        pathname={resolvedParams.year ? `/speakers/${year}` : '/speakers'}
        title={resolvedParams.year ? `Speakers ${year}` : 'Speakers'}
        breadcrumbTitle={resolvedParams.year ? `Speakers ${year}` : 'Speakers'}
        confYear={resolvedParams.year ? year : undefined}
        parentBreadcrumb={resolvedParams.year ? { name: 'Speakers', pathname: '/speakers' } : undefined}
      />
    </>
  );
}
