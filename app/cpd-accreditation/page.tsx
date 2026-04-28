import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getInformationPages } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'cpd-accreditation',
    canonical: '/cpd-accreditation',
    fallbackTitle: 'CPD Accreditation',
    fallbackDescription: 'Continuing Professional Development (CPD) accreditation details for conference attendees.',
  });
}

export default async function CpdAccreditationPage() {
  const data = await getInformationPages();
  const page = data?.pages?.find((p) => p.page_url === 'cpd-accreditation');

  return (
    <>
      <PageBanner
        title="CPD Accreditation"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'CPD Accreditation' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">

              <div className="r-mid-box p-20">
                <div className="row">
                  <div className="col-md-12">
                    {page?.page_description ? (
                      <div
                        style={{ textAlign: 'justify' }}
                        suppressHydrationWarning
                        dangerouslySetInnerHTML={{ __html: page.page_description }}
                      />
                    ) : (
                      <p style={{ textAlign: 'justify' }}>
                        CPD accreditation details will be published soon.
                      </p>
                    )}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/cpd-accreditation" title="CPD Accreditation" breadcrumbTitle="CPD Accreditation" />
    </>
  );
}
