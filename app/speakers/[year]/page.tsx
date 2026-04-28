import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageBanner from '@/components/PageBanner';
import PageJsonLd from '@/components/PageJsonLd';
import { getCmsSpeakers, getConferenceData, getConfShortName, getPageMeta, toSpeakerPhoto, toSlug } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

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
    description: pageMeta?.meta_description || `View all speakers at the ${confName} international conference.`,
    keywords: pageMeta?.meta_keywords,
    canonical: `/speakers/${year}`,
    schemaCode: conf?.schema_code,
  });
}

export default async function SpeakersYearPage({ params }: Props) {
  const { year } = await params;
  const [speakersData, confData] = await Promise.all([
    getCmsSpeakers().catch(() => null),
    getConferenceData().catch(() => null),
  ]);

  const validYears = new Set((confData?.conferences ?? []).map((c) => String(c.conf_year)));
  if (!validYears.has(String(year))) notFound();

  const isLatest = (confData?.conferences ?? []).find((c) => String(c.conf_year) === String(year))?.is_latest === true;

  const speakers = (speakersData?.speakers ?? [])
    .filter((s) => s.is_speaker === true && s.speaker_editions?.some((e) => e.conf_year === year && e.status === 1))
    .sort((a, b) => {
      const pa = a.speaker_editions?.find((e) => e.conf_year === year)?.priority ?? 999;
      const pb = b.speaker_editions?.find((e) => e.conf_year === year)?.priority ?? 999;
      return pa - pb;
    });

  if (speakers.length === 0 && !isLatest) {
    notFound();
  }

  return (
    <>
      <PageBanner
        title={`Speakers ${year}`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Speakers', href: '/speakers' },
          { label: `Speakers ${year}` },
        ]}
      />

      <section className="p-t-60 p-b-20 m-t_70">
        <div className="container bg-1 p-20">
          {speakers.length === 0 ? (
            <div className="text-center p-40">
              <h3>Speakers will be updated soon...</h3>
            </div>
          ) : (
          <div className="row">
            {speakers.map((speaker) => {
              const slug = toSlug(speaker.name);
              const photo = toSpeakerPhoto(speaker.photo);
              const program = speaker.program_editions?.find((e) => e.conf_year === year && e.status === 1);
              return (
                <div className="col-md-4" key={speaker.speaker_id}>
                  <div className="speakers-box">
                    <div className="icon">
                      <img
                        src={photo}
                        title={speaker.name}
                        alt={`${speaker.name}, Conference Speaker`}
                        className="img-responsive"
                        width={300}
                        height={300}
                        loading="lazy"
                      />
                    </div>
                    <div className="titel">
                      <div className="name">
                        <Link href={`/speaker/${slug}`} title={speaker.name}>{speaker.name}</Link>
                      </div>
                      <div className="sub">
                        {[speaker.affiliation, speaker.country].filter(Boolean).join(', ')}
                      </div>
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
