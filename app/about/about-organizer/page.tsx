import type { Metadata } from 'next';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { buildPageMetadata } from '@/lib/seo';
import { getInformationPages } from '@/lib/cms';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'about-organizer',
    canonical: '/about/about-organizer',
    fallbackTitle: 'About Organizer',
    fallbackDescription: 'Learn about Magnus Group, the organizer of the Nursing Research Conference.',
  });
}

export default async function AboutOrganizer() {
  const data = await getInformationPages();
  const page = data?.pages?.find((p) => p.page_url === 'about-organizer');

  return (
    <>
      <PageBanner
        title="About Organizer"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'About Organizer' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">
              <div className="row">
                <div className="col-md-12 p-20 p-t-0 p-b-10">
                  {page?.page_description ? (
                    <div
                      style={{ textAlign: 'justify' }}
                      suppressHydrationWarning
                      dangerouslySetInnerHTML={{ __html: page.page_description }}
                    />
                  ) : (
                    <>
                      <p style={{ textAlign: 'justify' }}>
                        Magnus Group (MG) is initiated to meet a need and to pursue collective goals of the scientific community specifically focusing in the field of Science, Engineering, and technology to endorse exchanging of the ideas &amp; knowledge which facilitate the collaboration between the scientists, academicians and researchers of same field or interdisciplinary research.
                      </p>
                      <p style={{ textAlign: 'justify' }}>
                        Magnus group is proficient in organizing conferences, meetings, seminars and workshops with the ingenious and peerless speakers throughout the world providing you and your organization with a broad range of networking opportunities to globalize your research and create your own identity.
                      </p>
                      <p style={{ textAlign: 'justify' }}>
                        Participation from 90 different countries and 1090 different Universities have contributed to the success of our conferences.
                      </p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
