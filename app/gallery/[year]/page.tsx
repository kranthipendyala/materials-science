import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import { notFound } from 'next/navigation';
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

  const photos = (event?.gallery ?? [])
    .filter((g) => g.status === 1)
    .map((g) => ({
      id: g.id,
      title: g.title,
      alt: g.alttitle || g.title || 'Conference Gallery',
      city: event?.city_name ?? '',
      country: event?.country_name ?? '',
      image: toS3Url(g.image),
    }));

  if (photos.length === 0) notFound();

  return (
    <>
      <PageBanner
        title={year}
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
