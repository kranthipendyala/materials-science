import type { Metadata } from 'next';
import PageBanner from '@/components/PageBanner';
import { getPastEvents, getConferenceData, toS3Url } from '@/lib/cms';
import { PLACEHOLDER } from '@/lib/dummy-data';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData().catch(() => null);
  const confName = conf?.shortname || '';
  return buildMetadata({
    title: `Gallery 2025${confName ? ` | ${confName}` : ''}`,
    description: `Photo gallery from the 2025 edition of the International Conference on Materials Science and Engineering.`,
    canonical: '/gallery-2025',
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
];

export default async function Gallery2025() {
  const pastEvents = await getPastEvents();
  const event = pastEvents?.find((e) => e.conf_year === '2025') ?? pastEvents?.[0];
  const cmsGallery = event?.gallery && event.gallery.length > 0 ? event.gallery : null;

  const bannerTitle = event
    ? `${event.conference_short_name} ${event.conf_year} | ${event.city_name}`
    : 'International Conference on Materials Science and Engineering 2025 | Singapore';

  return (
    <>
      <PageBanner
        title={bannerTitle}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: bannerTitle },
        ]}
      />

      <section id="section4" className="p-t-20 p-b-20">
        <div className="container">
          <div className="row col-md-12 p-t-20">
          </div>

          <div className="row m-b-20">
            <div className="text-center">
              <ul className="pagination">
                <li className="active"><a href="#">1</a></li>
                <li><a href="#">2</a></li>
                <li><a href="#">3</a></li>
                <li><a href="#" rel="next">&gt;</a></li>
                <li><a href="#">&raquo;</a></li>
              </ul>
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

          <div className="row m-b-40">
            <div className="text-center">
              <ul className="pagination">
                <li className="active"><a href="#">1</a></li>
                <li><a href="#">2</a></li>
                <li><a href="#">3</a></li>
                <li><a href="#" rel="next">&gt;</a></li>
                <li><a href="#">&raquo;</a></li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
