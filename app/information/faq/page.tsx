import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getInformationPages } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';
import FaqAccordion from './FaqAccordion';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'faq',
    canonical: '/information/faq',
    fallbackTitle: 'FAQ',
    fallbackDescription: 'Frequently asked questions about the conference — dates, venue, registration, and more.',
  });
}

export default async function FAQ() {
  const data = await getInformationPages();
  const faqs = (data?.faqs ?? []).slice().sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));

  return (
    <>
      <PageBanner
        title="FAQ"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'FAQ' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">
              <div className="faq">
                <FaqAccordion faqs={faqs} />
              </div>
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/information/faq" title="FAQ" breadcrumbTitle="FAQ" />
    </>
  );
}
