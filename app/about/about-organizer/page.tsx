import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import VideoCarousel from '@/components/VideoCarousel';
import PhotoGallery from '@/components/PhotoGallery';
import { buildPageMetadata } from '@/lib/seo';
import { withBase } from '@/lib/basePath';
import {
  getInformationPages,
  getUpcomingEditions,
  getPastEvents,
  extractYouTubeId,
  toS3Url,
  decodeHtmlEntities,
} from '@/lib/cms';
import { PLACEHOLDER } from '@/lib/dummy-data';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'about-organizer',
    canonical: '/about/about-organizer',
    fallbackTitle: 'About Organizer',
    fallbackDescription: 'Learn about Magnus Group, the organizer of the International Conference on Materials Science and Engineering.',
  });
}

function formatUpcomingDateRange(startDt: string, endDt: string): string {
  const [sd, sm, sy] = startDt.split('-').map(Number);
  const [ed] = endDt.split('-').map(Number);
  const start = new Date(sy, sm - 1, sd);
  const month = start.toLocaleDateString('en-US', { month: 'long' });
  return `${month} ${String(sd).padStart(2, '0')}-${String(ed).padStart(2, '0')}, ${sy}`;
}

export default async function AboutOrganizer() {
  const [data, upcomingEditions, pastEvents] = await Promise.all([
    getInformationPages(),
    getUpcomingEditions().catch(() => []),
    getPastEvents().catch(() => null),
  ]);

  const page = data?.pages?.find((p) => p.page_url === 'about-organizer');

  const sortedPastEvents = (pastEvents ?? [])
    .filter((pe) => pe.status === 1)
    .sort((a, b) => Number(b.conf_year) - Number(a.conf_year));

  const videoItems = sortedPastEvents.flatMap(
    (pe) => pe.videos?.filter((v) => v.status === 1 && v.home_display === 1) ?? []
  );

  const galleryEvents = sortedPastEvents.filter(
    (pe) => pe.gallery_link || (pe.gallery && pe.gallery.length > 0)
  );

  return (
    <>
      <PageBanner
        title="About Organizer"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'About Organizer' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">
              <div className="row">
                <div className="col-md-12 p-20 p-t-0 p-b-10">
                  {page?.page_description ? (
                    <div
                      style={{ textAlign: 'justify' }}
                      suppressHydrationWarning
                      dangerouslySetInnerHTML={{ __html: page.page_description }}
                    />
                  ) : (
                    <>
                      <p style={{ textAlign: 'justify' }}>
                        Magnus Group (MG) is initiated to meet a need and to pursue collective goals of the scientific community specifically focusing in the field of Science, Engineering, and technology to endorse exchanging of the ideas &amp; knowledge which facilitate the collaboration between the scientists, academicians and researchers of same field or interdisciplinary research.
                      </p>
                      <p style={{ textAlign: 'justify' }}>
                        Magnus group is proficient in organizing conferences, meetings, seminars and workshops with the ingenious and peerless speakers throughout the world providing you and your organization with a broad range of networking opportunities to globalize your research and create your own identity.
                      </p>
                      <p style={{ textAlign: 'justify' }}>
                        Participation from 90 different countries and 1090 different Universities have contributed to the success of our conferences.
                      </p>
                    </>
                  )}

                  {upcomingEditions.length > 0 && (
                    <div className="m-t-30">
                      <div className="heading whiteBg_heading m-b-20 text-left">
                        <h2>Upcoming Events</h2>
                      </div>
                      <div className="row upcoming-events">
                        {upcomingEditions.map((item) => {
                          const ed = item.edition;
                          if (!ed?.start_date_iso) return null;
                          const startDate = new Date(ed.start_date_iso + 'T00:00:00');
                          const monthAbbr = startDate.toLocaleDateString('en-US', { month: 'short' });
                          const dayNum = startDate.getDate();
                          const dateRange = ed.start_dt && ed.end_dt ? formatUpcomingDateRange(ed.start_dt, ed.end_dt) : '';
                          const titleRaw = `${ed.prefix_title || ''} ${ed.main_title || ''}`.trim();
                          const title = decodeHtmlEntities(titleRaw).replace(/\s+/g, ' ');
                          const href = item.url_link || '#';
                          return (
                            <div className="col-md-6 col-sm-12" key={item.id}>
                              <div className="upcoming-event-card">
                                <div className="event-date-badge">
                                  <div className="month">{monthAbbr}</div>
                                  <div className="day">{dayNum}</div>
                                </div>
                                <div className="event-info">
                                  <div className="date-range">{dateRange}</div>
                                  <a href={href} target="_blank" rel="noopener noreferrer" title={title} className="event-title">
                                    {title}
                                  </a>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Watch Past Conference Reviews */}
      <section className="p-0 section-skewed">
        <div className="container p-t-20 p-b-20">
          <div className="heading colorBg_heading m-b-20">
            <h2>Watch Past Conference Reviews</h2>
          </div>
          <VideoCarousel
            videos={
              videoItems.length > 0
                ? videoItems.map((v) => ({ id: extractYouTubeId(v.video_id), title: v.title }))
                : [{ id: '4-rvi49hklA', title: 'Materials Science Conference 2026 | Singapore' }]
            }
          />
          <div className="text-center m-t-20">
            <Link href="/video-gallery" className="btn btn-outline-theme" style={{ borderColor: '#fff', color: '#fff' }}>MORE CONFERENCE REVIEWS</Link>
          </div>
        </div>
      </section>

      {/* Photo Gallery */}
      <section className="p-0 section-skewed">
        <div className="container p-t-20 p-b-20">
          <div className="heading colorBg_heading m-b-40">
            <h2>Photo Gallery (Our Past Events)</h2>
          </div>
          <PhotoGallery
            albums={
              galleryEvents.length > 0
                ? galleryEvents.map((pe) => {
                    const cover = pe.gallery?.find((g) => g.home_image === 1)?.image || pe.gallery?.[0]?.image;
                    return {
                      year: String(pe.conf_year),
                      title: pe.conference_short_name,
                      location: pe.city_name,
                      image: cover ? toS3Url(cover) : PLACEHOLDER.gallery,
                      href: pe.gallery_link || withBase(`/gallery/${pe.conf_year}`),
                      photoCount: pe.gallery?.length,
                    };
                  })
                : ['2025', '2024', '2023'].map((year) => ({
                    year,
                    title: `International Conference on Materials Science and Engineering ${year}`,
                    location: 'Singapore',
                    image: PLACEHOLDER.gallery,
                    href: '#',
                  }))
            }
          />
        </div>
      </section>
      <PageJsonLd pathname="/about/about-organizer" title="About Organizer" breadcrumbTitle="About Organizer" />
    </>
  );
}
