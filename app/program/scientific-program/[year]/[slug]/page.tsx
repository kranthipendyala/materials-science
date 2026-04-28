import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import PageJsonLd from '@/components/PageJsonLd';
import { getCmsSpeakers, getConferenceData, toSpeakerPhoto, toSlug, decodeHtmlEntities } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ year: string; slug: string }> };

async function findProgram(year: string, slug: string) {
  const data = await getCmsSpeakers().catch(() => null);
  const shortname = data?.conference_shortname ?? 'CONF';
  const fullname = data?.conference_fullname ?? '';
  for (const speaker of data?.speakers ?? []) {
    for (const pe of speaker.program_editions ?? []) {
      if (pe.conf_year === year && pe.status === 1 && pe.title && toSlug(pe.title) === slug) {
        return { speaker, program: pe, shortname, fullname };
      }
    }
  }
  return null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year, slug } = await params;
  const [result, conf] = await Promise.all([findProgram(year, slug), getConferenceData().catch(() => null)]);
  if (!result) {
    return buildMetadata({
      title: 'Abstract Not Found',
      description: '',
      canonical: `/program/scientific-program/${year}/${slug}`,
    });
  }
  const { program, shortname, fullname } = result;
  return buildMetadata({
    title: program.meta_title || `${program.title} | Scientific Program ${year} | ${shortname}`,
    description: program.meta_description || program.title,
    keywords: program.meta_keywords || undefined,
    canonical: `/program/scientific-program/${year}/${slug}`,
    ogSiteName: fullname ? `${shortname} | ${fullname}` : undefined,
    schemaCode: conf?.schema_code,
  });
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
        title="Scientific Program"
        noH1
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Program', href: '/program/scientific-program' },
          { label: `Scientific Program ${year}`, href: `/program/scientific-program/${year}` },
          { label: decodeHtmlEntities(program.title), small: true },
        ]}
      />

      <section className="p-t-0 p-b-0 m-t_70">
        <div className="container p-20">
          <div className="row">
            <div className="col-md-8 p-t-80">
              <div className="speakers-box-lg">
                <div className="top">
                  {photo && (
                    <div className="icon">
                      <img alt={`${speaker.name}, Conference Speaker`} title={program.title} src={photo} className="img-responsive" />
                    </div>
                  )}
                  <div className="titel">
                    <div className="name text-b-color">
                      <Link href={`/speaker/${speakerSlug}`} title={speaker.name}>{speaker.name}</Link>
                    </div>
                    <div className="sub">{[speaker.affiliation, speaker.country].filter(Boolean).join(', ')}</div>
                  </div>
                </div>

                <div className="text program-title-wrap">
                  Title :{' '}
                  <h1>
                    <Link href={`/program/scientific-program/${year}/${slug}`} title={decodeHtmlEntities(program.title)}>
                      {decodeHtmlEntities(program.title)}
                    </Link>
                  </h1>
                </div>

                {program.abstract && (
                  <div className="text">
                    <h4 className="text-b-color">Abstract:</h4>
                    <div
                      className="lead"
                      style={{ textAlign: 'justify' }}
                      suppressHydrationWarning
                      dangerouslySetInnerHTML={{ __html: program.abstract }}
                    />
                  </div>
                )}

                {speaker.biography && (
                  <div className="text">
                    <h4 className="text-b-color">Biography:</h4>
                    <div
                      className="lead"
                      style={{ textAlign: 'justify' }}
                      suppressHydrationWarning
                      dangerouslySetInnerHTML={{ __html: speaker.biography }}
                    />
                  </div>
                )}
              </div>
            </div>
            <Sidebar />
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
