import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import { permanentRedirect, redirect } from 'next/navigation';
import PageBanner from '@/components/PageBanner';
import Link from 'next/link';
import { getCmsSpeakers, getConferenceData, getConfShortName, getPageMeta, toSpeakerPhoto, toSlug } from '@/lib/cms';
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
    getPageMeta(year, 'Committee').catch(() => null),
  ]);
  return buildMetadata({
    title: pageMeta?.meta_title || `Scientific Committee | ${confName}`,
    description:
      pageMeta?.meta_description ||
      `Meet the scientific committee members of the ${confName} international conference.`,
    keywords: pageMeta?.meta_keywords,
    canonical: `/scientific-committee/${year}`,
    schemaCode: conf?.schema_code,
  });
}

export default async function ScientificCommitteeYearPage({ params }: Props) {
  const { year } = await params;
  const [speakersData, confData] = await Promise.all([
    getCmsSpeakers({ view: 'list' }),
    getConferenceData(),
  ]);

  const validYears = new Set((confData?.conferences ?? []).map((c) => String(c.conf_year)));
  // Unknown/malformed year → redirect to the committee index instead of 404ing.
  // Guard on validYears.size so a CMS fetch that returns nothing doesn't redirect
  // every (possibly valid) year.
  //
  // A 4-digit year stays TEMPORARY (307) on purpose: 2028 isn't an edition today
  // but will be, and a 308 would be cached by Google and browsers past that point.
  // A non-4-digit segment can never become a valid year → 308.
  if (validYears.size && !validYears.has(String(year))) {
    if (!/^\d{4}$/.test(year)) permanentRedirect('/scientific-committee');
    redirect('/scientific-committee');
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
        title={`Scientific Committee ${year}`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Committee', href: '/scientific-committee' },
          { label: year },
        ]}
      />

      <section className="">
        <div className="container">
          {committee.length > 0 ? (
            <div className="row SCMembers_all">
              <h2 className="sr-only">Committee Members</h2>
              <div className="team-members">
                {committee.map((s, index) => (
                  <div key={index} className="col-md-2 col-sm-2 col-xs-6">
                    <div className="team-member">
                      <div className="team-image">
                        <img
                          src={toSpeakerPhoto(s.photo)}
                          title={s.name}
                          alt={`${s.name}, Scientific Committee Member`}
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
        pathname={`/scientific-committee/${year}`}
        title={`Scientific Committee ${year}`}
        breadcrumbTitle={`Scientific Committee ${year}`}
        confYear={year}
        parentBreadcrumb={{ name: 'Scientific Committee', pathname: '/scientific-committee' }}
      />
    </>
  );
}
