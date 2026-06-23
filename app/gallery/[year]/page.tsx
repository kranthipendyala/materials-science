import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import { permanentRedirect } from 'next/navigation';
import PageBanner from '@/components/PageBanner';
import { buildMetadata } from '@/lib/seo';
import { site } from '@/content/site';
import { getPastEvents, getConfShortName, getConferenceData, toS3Url } from '@/lib/cms';
import GalleryGrid from './GalleryGrid';
import GalleryLightbox from './GalleryLightbox';

type Props = { params: Promise<{ year: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { year } = await params;
  const [confName, conf] = await Promise.all([getConfShortName(year).catch(() => site.siteName), getConferenceData().catch(() => null)]);
  return buildMetadata({
    title: `${year} Gallery | Photo Gallery | ${confName}`,
    description: `Photo gallery from the ${year} edition of the International Conference on Materials Science and Engineering.`,
    canonical: `/gallery/${year}`,
    schemaCode: conf?.schema_code,
  });
}

export default async function GalleryYearPage({ params }: Props) {
  const { year } = await params;

  const events = await getPastEvents();
  const event = events?.find((e) => e.conf_year === year);

  const city = event?.city_name ?? '';
  const country = event?.country_name ?? '';
  const location = [city, country].filter(Boolean).join(', ');
  // Ignore CMS-supplied alttitle: feeds for this conference have stale
  // alts from unrelated events. Build a descriptive, on-topic alt from
  // the conference identity + edition + location.
  const photos = (event?.gallery ?? [])
    .filter((g) => g.status === 1)
    .map((g, i) => ({
      id: g.id,
      title: g.title,
      alt: [
        `Materials Science Conference ${year}`,
        location,
        `Photo ${i + 1}`,
      ].filter(Boolean).join(' - '),
      city,
      country,
      image: toS3Url(g.image),
    }));

  // Old/empty gallery slug (no live album). The route renders real albums for
  // years that have photos; this 308s only the dead ones to past events.
  if (photos.length === 0) permanentRedirect('/about/past-events');

  return (
    <>
      <PageBanner
        title={`Materials Conference ${year} Photo Gallery`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Gallery', href: '/gallery' },
          { label: year },
        ]}
      />

      <div className="container m-t_70">
        <div className="gallery" id="gallery">
          <GalleryGrid photos={photos} />
        </div>
      </div>

      <GalleryLightbox
        photos={photos.map((p) => ({
          src: p.image,
          alt: p.alt,
          caption: `${p.title} - ${Array.from(new Set([p.city, p.country].filter(Boolean))).join(', ')}`,
        }))}
      />
      <PageJsonLd pathname={`/gallery/${year}`} title={`${year} Gallery`} breadcrumbTitle={`${year} Gallery`} confYear={year} parentBreadcrumb={{ name: 'Gallery', pathname: '/gallery' }} />
    </>
  );
}
