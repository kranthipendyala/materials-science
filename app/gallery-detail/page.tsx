import type { Metadata } from 'next';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import { getPastEvents, getConferenceData, toS3Url } from '@/lib/cms';
import { PLACEHOLDER } from '@/lib/dummy-data';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData().catch(() => null);
  const confName = conf?.shortname || '';
  return buildMetadata({
    title: `Gallery${confName ? ` | ${confName}` : ''}`,
    description: `Gallery detail page for the International Conference on Materials Science and Engineering.`,
    canonical: '/gallery-detail',
    schemaCode: conf?.schema_code,
  });
}

const fallbackGalleryItems = [
  'A memorable group photo',
  'Patricia M. Burrell during her insightful Keynote Presentation',
  'Jane Murray delivering her keynote Presentation',
  'David John Wortley takes the stage for his keynote',
  'Mark Fullemann delivering his Keynote talk',
  'Elvessa Narvasa delivering her keynote presentation',
  'Networking session highlights',
  'Conference registration desk',
  'Poster presentation session',
  'Panel discussion on materials science innovation',
  'Awards ceremony highlights',
  'Closing ceremony group photo',
];

export default async function GalleryDetailPage() {
  const pastEvents = await getPastEvents();
  const event = pastEvents?.[0];
  const cmsGallery = event?.gallery && event.gallery.length > 0 ? event.gallery : null;

  const heading = event
    ? `${event.conference_short_name} ${event.conf_year} | ${event.city_name}`
    : 'International Conference on Materials Science and Engineering 2025 | Singapore';
  const subheading = event
    ? `${event.start_dt} - ${event.end_dt} | ${event.city_name}`
    : 'March 24-26, 2025 | Singapore';

  return (
    <>
      <PageBanner
        title="Gallery Detail"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Gallery', href: '/gallery' },
          { label: 'Gallery Detail' },
        ]}
      />

      <section id="section4" className="p-t-20 p-b-20">
        <div className="container">
          <div className="row col-md-12 p-t-20">
            <div className="heading m-b-20">
              <h2 className="text-b-color text-center">{heading}</h2>
              <p className="text-center">{subheading}</p>
            </div>
          </div>

          <div className="grid-layout grid-4-columns grid-loaded" data-item="grid-item" data-margin="30" data-lightbox="gallery">
            {cmsGallery
              ? cmsGallery.map((item, index) => (
                  <div className="grid-item img-zoom" key={index}>
                    <a title={item.title || item.alttitle} data-lightbox="gallery-item" href={toS3Url(item.image)}>
                      <img src={toS3Url(item.image)} alt="International Conference on Materials Science and Engineerings" />
                    </a>
                    <div className="gallery__info">
                      <h3>{item.title || item.alttitle} </h3>
                    </div>
                  </div>
                ))
              : fallbackGalleryItems.map((caption, index) => (
                  <div className="grid-item img-zoom" key={index}>
                    <a title={caption} data-lightbox="gallery-item" href={PLACEHOLDER.gallery}>
                      <img src={PLACEHOLDER.gallery} alt="International Conference on Materials Science and Engineerings" />
                    </a>
                    <div className="gallery__info">
                      <h3>{caption} </h3>
                    </div>
                  </div>
                ))}
          </div>

          <div className="row m-t-20">
            <div className="text-center">
              <Link href="/gallery" title="Back to Gallery" className="btn past-btn-dark">Back to Gallery</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
