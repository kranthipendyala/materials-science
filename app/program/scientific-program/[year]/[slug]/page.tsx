import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import RightSidebar from '@/components/RightSidebar';
import PageJsonLd from '@/components/PageJsonLd';
import { getProgramBySlug, getConferenceData, toSpeakerPhoto, toSlug, decodeHtmlEntities } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ year: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year, slug } = await params;
  const [result, conf] = await Promise.all([
    findProgram(year, slug),
    getConferenceData().catch(() => null),
  ]);
  const shortname = conf?.shortname || '';
  if (!result) {
    return buildMetadata({
      title: 'Program Not Found',
      description: '',
      canonical: `/program/scientific-program/${year}/${slug}`,
    });
  }
  const { speaker, program } = result;
  const cleanTitle = decodeHtmlEntities(program.title || '');
  const cleanAbstract = decodeHtmlEntities((program.abstract || '').replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
  const fallbackDescription = cleanAbstract.length > 0
    ? (cleanAbstract.length > 160 ? cleanAbstract.slice(0, 157) + '...' : cleanAbstract)
    : `${speaker.name}${speaker.affiliation ? `, ${speaker.affiliation}` : ''} — Scientific Program ${year}${shortname ? ` at ${shortname}` : ''}.`;

  return buildMetadata({
    title: program.meta_title || `${cleanTitle} | Scientific Program ${year}${shortname ? ` | ${shortname}` : ''}`,
    description: program.meta_description || fallbackDescription,
    keywords: program.meta_keywords || undefined,
    canonical: `/program/scientific-program/${year}/${slug}`,
    schemaCode: conf?.schema_code,
  });
}

async function findProgram(year: string, slug: string) {
  // Fetch the single { speaker, program } pair by-slug (~5KB) instead of
  // scanning the full ~2.3MB speakers list.
  return getProgramBySlug(year, slug).catch(() => null);
}

export default async function ProgramDetailPage({ params }: Props) {
  const { year, slug } = await params;
  const result = await findProgram(year, slug);
  if (!result) {
    // Dead historical talk slug (pruned from the CMS). The route itself is live —
    // current talks render — so we 308 only this missing slug to its LIVE year
    // listing if the year is a real edition, else the all-editions index. This
    // recovers the old page's equity without shadowing any working detail page.
    const conf = await getConferenceData().catch(() => null);
    const validYear = (conf?.conferences ?? []).some((c) => String(c.conf_year) === String(year));
    permanentRedirect(validYear ? `/program/scientific-program/${year}` : '/program/scientific-program');
  }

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
