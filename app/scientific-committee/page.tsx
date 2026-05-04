import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import { notFound } from 'next/navigation';
import PageBanner from '@/components/PageBanner';
import Link from 'next/link';
import { getCmsSpeakers, getCurrentEditionYear, getConferenceData, toSpeakerPhoto, toSlug } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'scientific-committee',
    canonical: '/scientific-committee',
    fallbackTitle: 'Scientific Committee',
    fallbackDescription: 'Meet the Scientific Committee of the Nursing Research Conference.',
  });
}

interface Props {
  params?: Promise<{ year?: string }>;
}

export default async function ScientificCommitteePage({ params }: Props) {
  const resolvedParams = params ? await params : {};
  const [speakersData, latestYear, confData] = await Promise.all([
    getCmsSpeakers(),
    getCurrentEditionYear(),
    getConferenceData(),
  ]);
  const year = resolvedParams.year || latestYear;

  // 404 only if the requested year isn't a known conference edition
  if (resolvedParams.year) {
    const validYears = new Set((confData?.conferences ?? []).map((c) => String(c.conf_year)));
    if (!validYears.has(String(resolvedParams.year))) notFound();
  }

  const committee = (speakersData?.speakers ?? [])
    .filter(
      (s) =>
        s.is_committee === true &&
        s.committee_editions?.some((e) => e.conf_year === year && e.status === 1)
    )
    .sort((a, b) => {
      const ae = a.committee_editions?.find((e) => e.conf_year === year);
      const be = b.committee_editions?.find((e) => e.conf_year === year);
      return (ae?.priority ?? 0) - (be?.priority ?? 0);
    });

  return (
    <>
      <PageBanner
        title="Scientific Committee"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Committee' },
        ]}
      />

      <section className="">
        <div className="container">
          {committee.length > 0 ? (
            <div className="row SCMembers_all">
              <div className="team-members">
                {committee.map((s, index) => (
                  <div key={index} className="col-md-2 col-sm-2 col-xs-6">
                    <div className="team-member">
                      <div className="team-image">
                        <img
                          src={toSpeakerPhoto(s.photo)}
                          title={s.name}
                          alt={`${s.name}, Speaker at Nursing Conferences`}
                        />
                      </div>
                      <div className="team-desc">
                        <h3>
                          <Link href={`/speaker/${toSlug(s.name)}`} title={s.name}>
                            {s.name}
                          </Link>
                        </h3>
                        <span>{s.affiliation}, {s.country}</span>
                      </div>
                      <div className="m-t-20 m-b-20 hidden-xs">
                        <Link
                          href={`/speaker/${toSlug(s.name)}`}
                          className="btn btn-theme-outline"
                          title={s.name}
                        >
                          View Profile
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="row SCMembers_all">
              <div className="alert alert-danger">Will be Updated Soon...!</div>
            </div>
          )}
        </div>
      </section>
      <PageJsonLd
        pathname={resolvedParams.year ? `/scientific-committee/${year}` : '/scientific-committee'}
        title={resolvedParams.year ? `Scientific Committee ${year}` : 'Scientific Committee'}
        breadcrumbTitle={resolvedParams.year ? `Scientific Committee ${year}` : 'Scientific Committee'}
        confYear={resolvedParams.year ? year : undefined}
        parentBreadcrumb={resolvedParams.year ? { name: 'Scientific Committee', pathname: '/scientific-committee' } : undefined}
      />
    </>
  );
}
