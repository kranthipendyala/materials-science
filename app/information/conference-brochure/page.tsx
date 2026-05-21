import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import BrochureFormClient from '@/components/BrochureFormClient';
import { getConferenceData, getInformationPages, toS3Url } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'conference-brochure',
    canonical: '/information/conference-brochure',
    fallbackTitle: 'Conference Brochure',
    fallbackDescription: 'Download the conference brochure for schedule, sessions, and registration information.',
  });
}

export default async function ConferenceBrochure() {
  const [conf, data] = await Promise.all([getConferenceData(), getInformationPages()]);
  const page = data?.pages?.find((p) => p.page_url === 'conference-brochure');
  const latest = conf?.conferences?.find((c) => c.is_latest);
  const pcId = conf?.pc_id ?? 0;
  const conferenceId = latest?.conference_id ?? 0;
  const brochureFile = latest?.brochure_file ? toS3Url(latest.brochure_file) : null;

  return (
    <>
      <PageBanner
        title="Conference Brochure"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Conference Brochure' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">
              {page?.page_description && (
                <div className="row">
                  <div className="col-md-12">
                    <div
                      style={{ textAlign: 'justify' }}
                      suppressHydrationWarning
                      dangerouslySetInnerHTML={{ __html: page.page_description }}
                    />
                  </div>
                </div>
              )}

              <div className="row">
                <div className="col-md-12">
                  <h3 className="text-b-color m-b-0"> Enter Your Details </h3>
                  <p> Please feel free to contact us for any information, all the queries will be answered by the conference secretariat <br />within 24 hrs. </p>

                  <BrochureFormClient pcId={pcId} conferenceId={conferenceId} brochureFile={brochureFile} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/information/conference-brochure" title="Conference Brochure" breadcrumbTitle="Conference Brochure" />
    </>
  );
}
