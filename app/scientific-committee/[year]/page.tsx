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
    getPageMeta(year, 'Committee').catch(() => null),
  ]);
  return buildMetadata({
    title: pageMeta?.meta_title || `Scientific Committee | ${confName}`,
    description: pageMeta?.meta_description || `Meet the scientific committee members of the ${confName} international conference.`,
    keywords: pageMeta?.meta_keywords,
    canonical: `/scientific-committee/${year}`,
    schemaCode: conf?.schema_code,
  });
}

export default async function ScientificCommitteeYearPage({ params }: Props) {
  const { year } = await params;
  const [speakersData, confData, confName] = await Promise.all([
    getCmsSpeakers().catch(() => null),
    getConferenceData().catch(() => null),
    getConfShortName(year).catch(() => ''),
  ]);

  const validYears = new Set((confData?.conferences ?? []).map((c) => String(c.conf_year)));
  if (!validYears.has(String(year))) notFound();

  const isLatest = (confData?.conferences ?? []).find((c) => String(c.conf_year) === String(year))?.is_latest === true;

  const members = (speakersData?.speakers ?? [])
    .filter((s) => s.is_committee === true && s.committee_editions?.some((e) => e.conf_year === year && e.status === 1))
    .sort((a, b) => {
      const pa = a.committee_editions?.find((e) => e.conf_year === year)?.priority ?? 999;
      const pb = b.committee_editions?.find((e) => e.conf_year === year)?.priority ?? 999;
      return pa - pb;
    });

  if (members.length === 0 && !isLatest) {
    notFound();
  }

  const edition = confData?.conferences?.find((c) => c.conf_year === year);
  const editionShortName = edition?.conference_short_name;
  const title = (editionShortName || [confName, year].filter(Boolean).join(' ')).trim().toUpperCase();

  return (
    <>
      <PageBanner
        title={title}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Committee', href: '/scientific-committee' },
          { label: title },
        ]}
      />

      <section className="p-t-20 p-b-20">
        <div className="container">
          {members.length === 0 ? (
            <div className="text-center p-40">
              <h3>Scientific Committee will be updated soon...</h3>
            </div>
          ) : (
          <div className="row SCMembers_all team-members team-members-shadow m-b-10 col-container-members">
            {members.map((member) => {
              const slug = toSlug(member.name);
              const photo = toSpeakerPhoto(member.photo);
              return (
                <div className="col-md-2 col-sm-4 col-xs-6 home-sc col-members" key={member.speaker_id}>
                  <div className="team-member">
                    <div className="team-image">
                      <img
                        src={photo}
                        title={member.name}
                        alt={`${member.name}, Conference Speaker`}
                        loading="lazy"
                      />
                    </div>
                    <div className="team-desc">
                      <h3>
                        <Link href={`/speaker/${slug}`} title={member.name}>{member.name}</Link>
                      </h3>
                      <span>{[member.affiliation, member.country].filter(Boolean).join(', ')}</span>
                      <div className="m-t-20 hidden-xs hidden-sm">
                        <Link href={`/speaker/${slug}`} className="btn btn-outline-theme" title={member.name}>
                          View Profile
                        </Link>
                      </div>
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
        pathname={`/scientific-committee/${year}`}
        title={`Scientific Committee ${year}`}
        breadcrumbTitle={`Scientific Committee ${year}`}
        confYear={year}
        parentBreadcrumb={{ name: 'Scientific Committee', pathname: '/scientific-committee' }}
      />
    </>
  );
}
