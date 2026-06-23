import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import { getCmsSpeakers, getConferenceData, getPastEvents } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'scientific-committee',
    canonical: '/scientific-committee',
    fallbackTitle: 'Scientific Committee',
    fallbackDescription:
      'Browse scientific committee members across all editions of the International Conference on Materials Science and Engineering.',
  });
}

export default async function ScientificCommitteePage() {
  const [speakersData, confData, pastEvents] = await Promise.all([
    getCmsSpeakers({ view: 'list' }).catch(() => null),
    getConferenceData().catch(() => null),
    getPastEvents().catch(() => null),
  ]);

  const yearSet = new Set<string>();
  for (const s of speakersData?.speakers ?? []) {
    for (const e of s.committee_editions ?? []) {
      if (e.status === 1 && e.conf_year) yearSet.add(e.conf_year);
    }
  }

  const conferences = confData?.conferences ?? [];

  const editions = Array.from(yearSet)
    .sort((a, b) => b.localeCompare(a))
    .map((year) => {
      const conf = conferences.find((c) => c.conf_year === year);
      const past = (pastEvents ?? []).find((e) => e.conf_year === year);
      const memberCount = (speakersData?.speakers ?? []).filter((s) =>
        s.committee_editions?.some((e) => e.conf_year === year && e.status === 1)
      ).length;
      const city = (conf?.city_name || past?.city_name || '').trim();
      const country = (conf?.country_name || past?.country_name || '').trim();
      const sameLocale = city && country && city.toLowerCase() === country.toLowerCase();
      return {
        year,
        title: conf?.conference_short_name || past?.conference_short_name || `Edition ${year}`,
        location: [city, sameLocale ? '' : country].filter(Boolean).join(', '),
        memberCount,
      };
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

      <div className="container m-t_70">
        <main className="gallery-grid edition-grid" id="committee-editions">
          {editions.map((edition, i) => (
            <Link
              href={`/scientific-committee/${edition.year}`}
              className="album-card fade-in visible"
              style={{ animationDelay: `${i * 0.1}s` }}
              aria-label={`View scientific committee: ${edition.title}`}
              key={edition.year}
            >
              <div
                className="album-image-container"
                style={{ background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)' }}
              >
                <div className="album-overlay"></div>
                <div className="album-year">{edition.year}</div>
                <div className="album-info">
                  <h3 className="album-title">{edition.title}</h3>
                  {edition.location && <p className="album-location">{edition.location}</p>}
                </div>
              </div>
            </Link>
          ))}
        </main>

        {editions.length > 0 && (
          <section className="stats">
            <div className="stats-grid">
              <div>
                <div className="stat-number">{editions.length}</div>
                <div className="stat-label">Editions</div>
              </div>
              <div>
                <div className="stat-number">{editions.reduce((sum, e) => sum + e.memberCount, 0)}</div>
                <div className="stat-label">Committee Members</div>
              </div>
            </div>
          </section>
        )}
      </div>
      <PageJsonLd pathname="/scientific-committee" title="Scientific Committee" breadcrumbTitle="Scientific Committee" />
    </>
  );
}
