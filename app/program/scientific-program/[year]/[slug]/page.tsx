import { notFound } from 'next/navigation';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import RightSidebar from '@/components/RightSidebar';
import PageJsonLd from '@/components/PageJsonLd';
import { getCmsSpeakers, toSpeakerPhoto, toSlug } from '@/lib/cms';

type Props = { params: Promise<{ year: string; slug: string }> };

async function findProgram(year: string, slug: string) {
  const data = await getCmsSpeakers().catch(() => null);
  for (const speaker of data?.speakers ?? []) {
    for (const pe of speaker.program_editions ?? []) {
      if (pe.conf_year === year && pe.status === 1 && pe.title && toSlug(pe.title) === slug) {
        return { speaker, program: pe };
      }
    }
  }
  return null;
}

export default async function ProgramDetailPage({ params }: Props) {
  const { year, slug } = await params;
  const result = await findProgram(year, slug);
  if (!result) notFound();

  const { speaker, program } = result;
  const photo = toSpeakerPhoto(speaker.photo);
  const speakerSlug = toSlug(speaker.name);

  return (
    <>
      <PageBanner
        title={program.title}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Program', href: '/program/scientific-program' },
          { label: `Scientific Program ${year}`, href: `/program/scientific-program/${year}` },
          { label: program.title },
        ]}
      />

      <section className="">
        <div className="container">
          <div className="row">
            <div className="col-md-8 col-xs-12">
              <div className="speakers-box-lg">
                <div className="top">
                  <div className="icon">
                    <img alt={speaker.name} title={program.title} src={photo} className="img-responsive" />
                  </div>
                  <div className="titel">
                    <div className="name text-b-color">
                      <Link href={`/speaker/${speakerSlug}`} title={speaker.name}>{speaker.name}</Link>
                    </div>
                    <div className="sub">{[speaker.affiliation, speaker.country].filter(Boolean).join(', ')}</div>
                  </div>
                </div>

                <div className="text">
                  <h5>Title: {program.title}</h5>

                  {program.abstract && (
                    <>
                      <h4 className="text-b-color"> Abstract: </h4>
                      <div
                        style={{ textAlign: 'justify' }}
                        suppressHydrationWarning
                        dangerouslySetInnerHTML={{ __html: program.abstract }}
                      />
                    </>
                  )}
                </div>

                {speaker.biography && (
                  <div className="text">
                    <h4 className="text-b-color"> Biography: </h4>
                    <div
                      style={{ textAlign: 'justify' }}
                      suppressHydrationWarning
                      dangerouslySetInnerHTML={{ __html: speaker.biography }}
                    />
                  </div>
                )}
              </div>
            </div>

            <RightSidebar />

          </div>
        </div>
      </section>
      <PageJsonLd
        pathname={`/program/scientific-program/${year}/${slug}`}
        title={program.title}
        breadcrumbTitle={program.title}
        confYear={year}
        grandparentBreadcrumb={{ name: 'Scientific Program', pathname: '/program/scientific-program' }}
        parentBreadcrumb={{ name: `Scientific Program ${year}`, pathname: `/program/scientific-program/${year}` }}
      />
    </>
  );
}
