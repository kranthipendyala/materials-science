import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getInformationPages } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'accommodation',
    canonical: '/information/accommodation',
    fallbackTitle: 'Accommodation',
    fallbackDescription: 'Conference accommodation details and hotel information.',
  });
}

export default async function Accommodation() {
  const data = await getInformationPages();
  const page = data?.pages?.find((p) => p.page_url === 'accommodation');

  return (
    <>
      <PageBanner
        title="Accommodation"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Accommodation' },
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
                  ) : (<>
                  <p style={{ textAlign: 'justify' }}>
                    We have chosen <strong>&quot;Village Hotel Changi&quot;</strong> for your accommodation
                  </p>

                  <p style={{ textAlign: 'justify' }}>
                    <strong>Hotel Address</strong>:<br />
                    Village Hotel Changi<br />
                    1 Netheravon Rd, Singapore 508502
                  </p>

                  <ul>
                    <li style={{ textAlign: 'justify' }}>
                      Please mention the conference name, dates along with the organizer &quot;<strong>Magnus Group</strong>&quot;, if you wish to contact the hotel reception<em>.&nbsp;</em>
                    </li>
                    <li style={{ textAlign: 'justify' }}>
                      Group rate will be honored 3 days pre and post event days.
                    </li>
                  </ul>

                  <p style={{ textAlign: 'justify' }}>
                    <strong>Room Amenities and Services:</strong>
                  </p>

                  <ul>
                    <li style={{ textAlign: 'justify' }}>Complimentary breakfast</li>
                    <li style={{ textAlign: 'justify' }}>Free Wi-Fi</li>
                  </ul>

                  <p style={{ textAlign: 'justify' }}>
                    <strong>Standard check-in time: 02:00 PM | Check-out time: 12:00 PM</strong>
                  </p>
                  </>)}
                </div>
                <div className="col-md-12">
                  <div className="map">
                    <iframe
                      src="https://www.google.com/maps/embed?pb=!1m28!1m12!1m3!1d31909.505550552443!2d103.95883054927715!3d1.3637502898761253!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!4m13!3e0!4m5!1s0x31da17d693d0cde3%3A0xd6d6dd5e414e4503!2sAirport%20Boulevard%2C%20Changi%20Airport%20Singapore%20(SIN)%2C%20Singapore!3m2!1d1.3644201999999999!2d103.99153079999999!4m5!1s0x31da3c1790ad230f%3A0x9a82f5d6e0a2ca90!2svillage%20hotel%20changi!3m2!1d1.3905295!2d103.9861217!5e0!3m2!1sen!2sin!4v1637303221441!5m2!1sen!2sin"
                      width="100%"
                      height="400"
                      style={{ border: 0 }}
                      allowFullScreen
                      loading="lazy"
                      title="Conference Accommodation Location"
                      referrerPolicy="no-referrer-when-downgrade"
                    ></iframe>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/information/accommodation" title="Accommodation" breadcrumbTitle="Accommodation" />
    </>
  );
}
