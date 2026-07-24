import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import AbstractFormClient from '@/components/AbstractFormClient';
import { getConferenceData } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';
import { withBase } from '@/lib/basePath';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'submit-abstract',
    canonical: '/submit-abstract',
    fallbackTitle: 'Submit Abstract',
    fallbackDescription: 'Submit your abstract for the International Conference on Materials Science and Engineering. Oral and poster presentations available in-person and virtual.',
  });
}

export default async function SubmitAbstractPage() {
  const conf = await getConferenceData();
  const pcId = conf?.pc_id ?? 0;
  const conferenceId = conf?.conferences?.find(c => c.is_latest)?.conference_id ?? 0;

  // Sample abstract file comes from the primary conference `pdfs[]` feed: the
  // standard, active entry for slug "abstract-submission-sample". pdf_file is an
  // absolute (S3) URL — do NOT wrap in withBase. Fall back to the bundled static
  // file (which does need withBase) when no uploaded file exists.
  const samplePdf = (conf?.pdfs ?? []).find(
    (p) => p.page_url === "abstract-submission-sample" && p.standard === 1 && p.status === 1,
  );
  const sampleAbstractUrl = samplePdf?.pdf_file || withBase("/abstract-submission-sample.docx");

  return (
    <>
      <PageBanner
        title="Submit Abstract"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Submit Abstract' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />

            <div className="col-md-9">
              <div className="row center">

                <div className="col-md-12 register-form p-b-20">
                  <div className="row col-md-12 p-t-20">
                  </div>

                  <div className="row">
                    <div className="col-md-7"> </div>
                    <div className="col-md-5">
                      <div className="download-btn">
                        <a href={sampleAbstractUrl} download><i className="fa fa-cloud-download" aria-hidden="true"></i>Download Sample Abstract File</a>
                      </div>
                    </div>
                  </div>

                  <AbstractFormClient pcId={pcId} conferenceId={conferenceId} />
                </div>

              </div>
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/submit-abstract" title="Submit Abstract" breadcrumbTitle="Submit Abstract" />
    </>
  );
}
