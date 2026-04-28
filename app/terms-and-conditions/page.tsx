import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getConferenceData, getInformationPages } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const [data, conf] = await Promise.all([
    getInformationPages().catch(() => null),
    getConferenceData().catch(() => null),
  ]);
  const page = data?.terms_conditions;
  return buildMetadata({
    title: page?.meta_title || 'Terms and Conditions',
    description: page?.meta_description || 'Terms and Conditions',
    keywords: page?.meta_keywords,
    canonical: '/terms-and-conditions',
    schemaCode: conf?.schema_code,
  });
}

export default async function TermsAndConditionsPage() {
  const data = await getInformationPages();
  const page = data?.terms_conditions;
  const title = page?.page_name?.trim() || 'Terms and Conditions';
  const html = page?.page_description || '';

  return (
    <>
      <PageBanner
        title={title}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: title },
        ]}
      />
      <section className="p-0">
        <div className="container p-t-20 p-b-40">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">
              {html ? (
                <div
                  style={{ textAlign: 'justify' }}
                  suppressHydrationWarning
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              ) : (
                <p>No content available.</p>
              )}
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/terms-and-conditions" title="Terms and Conditions" breadcrumbTitle="Terms and Conditions" />
    </>
  );
}
