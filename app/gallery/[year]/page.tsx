import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import { permanentRedirect, redirect } from 'next/navigation';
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

  // No live album at this slug. The route renders real albums for years that
  // have photos; only the empty ones land here. Destination is /gallery (which
  // lists every year that HAS an album) rather than /about/past-events — a
  // gallery URL should resolve to the gallery.
  //
  // Status depends on whether the slug can ever become valid:
  //   - non-4-digit (retired legacy album slugs like
  //     "world-nanotechnology-conference-dubai-uae") can never become a year →
  //     308, so Google consolidates and stops recrawling them.
  //   - a real 4-digit year whose photos simply aren't uploaded yet → 307. A 308
  //     here would be cached by Google and browsers and would outlive the upload.
  if (photos.length === 0) {
    if (!/^\d{4}$/.test(year)) permanentRedirect('/gallery');
    redirect('/gallery');
  }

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
