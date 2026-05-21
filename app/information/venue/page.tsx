import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getInformationPages, getConferenceData } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'venue',
    canonical: '/information/venue',
    fallbackTitle: 'Venue',
    fallbackDescription: 'Conference venue details. View venue address, map, and directions.',
  });
}

export default async function VenuePage() {
  const [data, conf] = await Promise.all([getInformationPages(), getConferenceData()]);
  const page = data?.pages?.find((p) => p.page_url === 'venue');
  const latest = conf?.conferences?.find((c) => c.is_latest);
  const mapEmbed = latest?.venue?.embed_map_tag || '';
  const venueName = latest?.venue?.name?.trim() || latest?.conference_venue?.trim() || '';
  const mapTitle = venueName ? `${venueName} - Conference Venue Location` : 'Conference Venue Location';

  // CMS sometimes returns raw <iframe ...> HTML. Inject title + referrerpolicy
  // when missing so the rendered iframe is a11y/SEO-compliant.
  const enrichedMapEmbed = mapEmbed.includes('<iframe')
    ? mapEmbed
        .replace(/<iframe\b(?![^>]*\btitle=)/i, `<iframe title="${mapTitle.replace(/"/g, '&quot;')}"`)
        .replace(/<iframe\b(?![^>]*\breferrerpolicy=)/i, '<iframe referrerpolicy="no-referrer-when-downgrade"')
    : mapEmbed;

  return (
    <>
      <PageBanner
        title="Venue"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Venue' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">
              <div className="row box m-b-40">
                <div className="col-md-12">
                  {page?.page_description ? (
                    <div
                      style={{ textAlign: 'justify' }}
                      suppressHydrationWarning
                      dangerouslySetInnerHTML={{ __html: page.page_description }}
                    />
                  ) : (
                    <>
                      <p className="lead"> The conference will takes place in the following dates and location: </p>
                      <p style={{ textAlign: 'justify' }}>
                        <strong>Venue Address</strong>:<br />
                        Village Hotel Changi<br />
                        1 Netheravon Rd, Singapore 508502
                      </p>
                      <p style={{ textAlign: 'justify' }}>
                        <strong>Conference Dates</strong>:&nbsp;March 18-20, 2027
                      </p>
                    </>
                  )}
                </div>
                <div className="col-md-12">
                  <div className="map">
                    {mapEmbed ? (
                      mapEmbed.includes('<iframe') ? (
                        <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: enrichedMapEmbed }} />
                      ) : (
                        <iframe
                          src={mapEmbed}
                          width="100%"
                          height="400"
                          style={{ border: 0 }}
                          allowFullScreen
                          loading="lazy"
                          title={mapTitle}
                          referrerPolicy="no-referrer-when-downgrade"
                        ></iframe>
                      )
                    ) : (
                      <iframe
                        src="https://www.google.com/maps/embed?pb=!1m28!1m12!1m3!1d31909.505550552443!2d103.95883054927715!3d1.3637502898761253!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!4m13!3e0!4m5!1s0x31da17d693d0cde3%3A0xd6d6dd5e414e4503!2sAirport%20Boulevard%2C%20Changi%20Airport%20Singapore%20(SIN)%2C%20Singapore!3m2!1d1.3644201999999999!2d103.99153079999999!4m5!1s0x31da3c1790ad230f%3A0x9a82f5d6e0a2ca90!2svillage%20hotel%20changi!3m2!1d1.3905295!2d103.9861217!5e0!3m2!1sen!2sin!4v1637303221441!5m2!1sen!2sin"
                        width="100%"
                        height="400"
                        style={{ border: 0 }}
                        allowFullScreen
                        loading="lazy"
                        title={mapTitle}
                        referrerPolicy="no-referrer-when-downgrade"
                      ></iframe>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/information/venue" title="Venue" breadcrumbTitle="Venue" />
    </>
  );
}
