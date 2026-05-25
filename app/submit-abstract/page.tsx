import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import AbstractFormClient from '@/components/AbstractFormClient';
import { getFormIds } from '@/lib/cms';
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
  const { pcId, conferenceId } = await getFormIds();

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
                        <a href={withBase("/abstract-submission-sample.docx")} download><i className="fa fa-cloud-download" aria-hidden="true"></i>Download Sample Abstract File</a>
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
