import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import { getCmsSpeakers, getConferenceData, getPastEvents } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'scientific-program',
    canonical: '/program/scientific-program',
    fallbackTitle: 'Scientific Program',
    fallbackDescription:
      'Browse scientific programs across all editions of the International Conference on Materials Science and Engineering.',
  });
}

export default async function ScientificProgramPage() {
  const [speakersData, confData, pastEvents] = await Promise.all([
    getCmsSpeakers({ view: 'list' }).catch(() => null),
    getConferenceData().catch(() => null),
    getPastEvents().catch(() => null),
  ]);

  const yearSet = new Set<string>();
  for (const s of speakersData?.speakers ?? []) {
    for (const e of s.program_editions ?? []) {
      if (e.status === 1 && e.conf_year) yearSet.add(e.conf_year);
    }
  }

  const conferences = confData?.conferences ?? [];

  const editions = Array.from(yearSet)
    .sort((a, b) => b.localeCompare(a))
    .map((year) => {
      const conf = conferences.find((c) => c.conf_year === year);
      const past = (pastEvents ?? []).find((e) => e.conf_year === year);
      const programCount = (speakersData?.speakers ?? []).filter((s) =>
        s.program_editions?.some((e) => e.conf_year === year && e.status === 1)
      ).length;
      const city = (conf?.city_name || past?.city_name || '').trim();
      const country = (conf?.country_name || past?.country_name || '').trim();
      const sameLocale = city && country && city.toLowerCase() === country.toLowerCase();
      return {
        year,
        title: conf?.conference_short_name || past?.conference_short_name || `Edition ${year}`,
        location: [city, sameLocale ? '' : country].filter(Boolean).join(', '),
        programCount,
      };
    });

  return (
    <>
      <PageBanner
        title="Scientific Program"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Program' },
        ]}
      />

      <div className="container m-t_70">
        <main className="gallery-grid edition-grid" id="program-editions">
          {editions.map((edition, i) => (
            <Link
              href={`/program/scientific-program/${edition.year}`}
              className="album-card fade-in visible"
              style={{ animationDelay: `${i * 0.1}s` }}
              aria-label={`View scientific program: ${edition.title}`}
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
                <div className="stat-number">{editions.reduce((sum, e) => sum + e.programCount, 0)}</div>
                <div className="stat-label">Total Presentations</div>
              </div>
            </div>
          </section>
        )}
      </div>
      <PageJsonLd pathname="/program/scientific-program" title="Scientific Program" breadcrumbTitle="Scientific Program" />
    </>
  );
}
