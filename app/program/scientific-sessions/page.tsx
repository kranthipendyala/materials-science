import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import Link from 'next/link';
import { sessions as dummySessions } from '@/lib/dummy-data';
import { getScientificSessions } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'scientific-sessions',
    canonical: '/program/scientific-sessions',
    fallbackTitle: 'Scientific Sessions',
    fallbackDescription: 'Explore the scientific sessions covered at the International Conference on Materials Science and Engineering.',
  });
}

export default async function ScientificSessionsPage() {
  const sessionsData = await getScientificSessions({ view: 'list' });

  const cmsSessions = sessionsData?.sessions
    // Listing shows only sessions_page sessions; keyword_page SEO landing pages
    // have their own URL/detail page but must not appear on the listing.
    ?.filter((s) => s.status === 1 && s.sessions_page === 1)
    .sort((a, b) => a.priority - b.priority) ?? [];

  const useCms = cmsSessions.length > 0;

  return (
    <>
      <PageBanner
        title="Scientific Sessions"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Sessions' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">
              <div className="row">
                <div className="col-md-12 related-sessions">
                  <ul>
                    {useCms
                      ? cmsSessions.map((session, index) => (
                          <li key={index}>
                            {' '}<Link href={`/program/scientific-sessions/${session.page_url}`} title={session.title}>
                              <span>{index + 1}. </span>{session.title}
                            </Link>
                          </li>
                        ))
                      : dummySessions.map((session, index) => (
                          <li key={index}>
                            {' '}<Link href="/program/scientific-sessions" title={session.title}>
                              <span>{index + 1}. </span>{session.title}
                            </Link>
                          </li>
                        ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/program/scientific-sessions" title="Scientific Sessions" breadcrumbTitle="Scientific Sessions" />
    </>
  );
}
