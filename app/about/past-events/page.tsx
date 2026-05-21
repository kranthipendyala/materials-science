import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getPastEvents, toS3Url } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'past-events',
    canonical: '/about/past-events',
    fallbackTitle: 'Past Events',
    fallbackDescription: 'Browse past editions of the International Conference on Materials Science and Engineering — books, programs, galleries, and speakers.',
  });
}

function parseDDMMYYYY(s: string): Date | null {
  if (!s) return null;
  const parts = s.split('-');
  if (parts.length !== 3) return null;
  const d = parts[0].length === 4
    ? new Date(`${parts[0]}-${parts[1]}-${parts[2]}T00:00:00`)
    : new Date(`${parts[2]}-${parts[1]}-${parts[0]}T00:00:00`);
  return isNaN(d.getTime()) ? null : d;
}

function formatEventDates(startDt: string, endDt: string): { monthShort: string; days: string; formatted: string } {
  const start = parseDDMMYYYY(startDt);
  if (!start) return { monthShort: '', days: '', formatted: startDt };
  const monthLong = start.toLocaleDateString('en-US', { month: 'long' });
  const monthShort = start.toLocaleDateString('en-US', { month: 'short' });
  const startDay = String(start.getDate()).padStart(2, '0');
  const year = start.getFullYear();
  const end = parseDDMMYYYY(endDt);
  const days = end && !isNaN(end.getTime()) && end.getDate() !== start.getDate()
    ? `${startDay}-${String(end.getDate()).padStart(2, '0')}`
    : startDay;
  return { monthShort, days, formatted: `${monthLong} ${days}, ${year}` };
}

export default async function PastEventsPage() {
  const allEvents = await getPastEvents();
  const events = (allEvents ?? []).filter((e) => e.status === 1);

  return (
    <>
      <PageBanner
        title="Past Events"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'About' },
          { label: 'Past Events' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">

              <div className="row">
                <div className="col-md-12 p-0">
                  <div className="eventBox">
                    {events.length === 0 ? (
                      <p>No past events available.</p>
                    ) : (
                      events.map((event) => {
                        const { monthShort, days, formatted } = formatEventDates(event.start_dt, event.end_dt);
                        const title = `${event.prefix_title || ''}${event.main_title || event.conference_short_name || ''}`.trim();
                        const location = Array.from(new Set([event.city_name, event.country_name].filter(Boolean))).join(', ');
                        const bookHref = event.book_pdf ? toS3Url(event.book_pdf) : (event.book_link || '#');
                        const programHref = event.program_pdf ? toS3Url(event.program_pdf) : (event.program_link || '#');
                        const bookImg = event.book_img ? toS3Url(event.book_img) : '';
                        const programImg = event.program_img ? toS3Url(event.program_img) : '';
                        const showGallery = !!(event.gallery?.length) && !!event.conf_year;
                        const showSpeakers = !!(event.speakers?.length) && !!event.conf_year;

                        return (
                          <div id="eventBox" key={event.conference_id}>
                            <div className="b-date">
                              {monthShort} <span>{days}</span>
                            </div>
                            <div className="eventContent">
                              <p className="date">{formatted}</p>
                              <div className="eventTitel">
                                <Link href={`/${event.conf_year}`} title={title} target="_blank" rel="noopener noreferrer">
                                  {title}{location ? ` | ${location}` : ''}
                                </Link>
                              </div>
                              <div className="eventText">
                                <p style={{ textAlign: 'justify' }}>{event.past_descr || event.short_descr || event.overview || ''}</p>
                              </div>

                              <div className="col-md-8 col-xs-12 center p-0">
                                <div className="row m-t-20">
                                  <div className="col-md-4 col-sm-4 col-xs-6 p-l-0">
                                    <div className="pastBook">
                                      <div className="image">
                                        <Link href={bookHref} title={`${title} Book`} target="_blank" rel="noopener noreferrer">
                                          {bookImg ? (
                                            <img src={bookImg} className="center" alt={`${title} Book`} />
                                          ) : (
                                            <div style={{ height: 180, background: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa', fontSize: 13 }}>No Image</div>
                                          )}
                                        </Link>
                                      </div>
                                      <div className="booklink">
                                        <Link href={bookHref} title={`${title} Book`} target="_blank" rel="noopener noreferrer"> Book </Link>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="col-md-4 col-sm-4 col-xs-6 p-l-0">
                                    <div className="pastBook">
                                      <div className="image">
                                        <Link href={programHref} title={`${title} Program`} target="_blank" rel="noopener noreferrer">
                                          {programImg ? (
                                            <img src={programImg} alt={`${title} Program`} />
                                          ) : (
                                            <div style={{ height: 180, background: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa', fontSize: 13 }}>No Image</div>
                                          )}
                                        </Link>
                                      </div>
                                      <div className="programlink">
                                        <Link href={programHref} title={`${title} Program`} target="_blank" rel="noopener noreferrer"> Program </Link>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="col-md-4 col-sm-4 col-xs-12 pastevent p-l-0">
                                    {showGallery && (
                                      <div className="links">
                                        <Link href={`/gallery/${event.conf_year}`} title={`${event.conf_year} Gallery`} className="bg1">
                                          <span>{event.conf_year} Gallery</span>
                                        </Link>
                                      </div>
                                    )}
                                    {showSpeakers && (
                                      <div className="links">
                                        <Link href={`/speakers/${event.conf_year}`} title={`${event.conf_year} Speakers`} className="bg2">
                                          <span>{event.conf_year} Speakers</span>
                                        </Link>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>

                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/about/past-events" title="Past Events" breadcrumbTitle="Past Events" />
    </>
  );
}
