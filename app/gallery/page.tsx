import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import { getPastEvents, toS3Url } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'gallery',
    canonical: '/gallery',
    fallbackTitle: 'Photo Gallery',
    fallbackDescription: 'Browse photo galleries from past editions of the International Conference on Materials Science and Engineering.',
  });
}

export default async function GalleryPage() {
  const events = await getPastEvents();

  const albums = (events ?? [])
    .filter((e) => e.status === 1 && e.gallery && e.gallery.length > 0)
    .sort((a, b) => (b.conf_year ?? '').localeCompare(a.conf_year ?? ''))
    .map((e) => {
      const cover =
        e.gallery.find((g) => g.mark_banner === 1) ??
        e.gallery.find((g) => g.home_display === 1) ??
        e.gallery[0];
      return {
        year: e.conf_year,
        title: e.conference_short_name,
        location: Array.from(new Set([e.city_name, e.country_name].filter(Boolean))).join(', '),
        slug: e.conf_year,
        image: toS3Url(cover.image),
        photoCount: e.gallery.length,
      };
    });

  const totalPhotos = albums.reduce((sum, a) => sum + a.photoCount, 0);
  const uniqueCountries = new Set(albums.map((a) => a.location.split(', ').pop())).size;

  return (
    <>
      <PageBanner
        title="Gallery"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Gallery' },
        ]}
      />

      <div className="container m-t_70">
        <main className="gallery-grid" id="gallery">
          {albums.map((album, i) => (
            <Link
              href={`/gallery/${album.slug}`}
              className="album-card fade-in visible"
              style={{ animationDelay: `${i * 0.1}s` }}
              aria-label={`Open album: ${album.title}`}
              key={album.slug}
            >
              <div className="album-image-container">
                <img
                  src={album.image}
                  alt={album.title}
                  className="album-image"
                  width={640}
                  height={180}
                  loading={i < 4 ? 'eager' : 'lazy'}
                />
                <div className="album-overlay"></div>
                <div className="album-year">{album.year}</div>
                <div className="album-info">
                  <h3 className="album-title">{album.title}</h3>
                  <p className="album-location">{album.location}</p>
                </div>
              </div>
            </Link>
          ))}
        </main>

        {albums.length > 0 && (
          <section className="stats">
            <div className="stats-grid">
              <div>
                <div className="stat-number">{albums.length}</div>
                <div className="stat-label">Photo Albums</div>
              </div>
              <div>
                <div className="stat-number">{totalPhotos}+</div>
                <div className="stat-label">Total Photos</div>
              </div>
              <div>
                <div className="stat-number">{uniqueCountries}</div>
                <div className="stat-label">Countries</div>
              </div>
            </div>
          </section>
        )}
      </div>
      <PageJsonLd pathname="/gallery" title="Photo Gallery" breadcrumbTitle="Gallery" />
    </>
  );
}
