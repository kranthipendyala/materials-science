import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageBanner from '@/components/PageBanner';
import PageJsonLd from '@/components/PageJsonLd';
import { PLACEHOLDER, speakers as dummySpeakers, committeeMembers } from '@/lib/dummy-data';
import { getConferenceData, getPastEvents, toSpeakerPhoto, toS3Url, extractYouTubeId } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params?: Promise<{ year?: string }> }): Promise<Metadata> {
  const [p, conf, events] = await Promise.all([
    params ? params : Promise.resolve({} as { year?: string }),
    getConferenceData().catch(() => null),
    getPastEvents().catch(() => null),
  ]);
  const year = p.year || '2025';
  const event = events?.find((e) => e.conf_year === year);
  const canonical = p.year ? `/${year}` : '/past-events-2025';
  return buildMetadata({
    title: event?.conference_short_name ? `${event.conference_short_name} | Past Event` : `Past Event ${year}`,
    description: `Highlights, gallery, speakers and program from the ${year} edition of the conference.`,
    canonical,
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

const fallbackScientificProgram = [
  { type: 'Keynote Presentation (In-Person)', title: 'Self-care and caring: Bringing it together in public health', name: 'Patricia M Burrell', designation: 'Hawaii Pacific University, United States' },
  { type: 'Keynote Presentation (In-Person)', title: 'Using props when caring for people with moderate to severe dementia; Supporting personhood or elaborate lies?', name: 'Jane Murray', designation: 'Northumbria University, United Kingdom' },
  { type: 'Keynote Presentation (In-Person)', title: 'The impact of AI and immersive technologies on public health futures', name: 'David John Wortley', designation: 'World Lifestyle Medicine Education Services, United Kingdom' },
  { type: 'Keynote Presentation (In-Person)', title: "Embracing medical robots in today's highly interconnected world", name: 'Elvessa Narvasa', designation: 'Quebec CCN, Canada' },
  { type: 'Oral Presentation (In-Person)', title: 'Navigating the "intersectionality" of Australian home care', name: 'Jenny Mee', designation: 'Federation University Australia, Australia' },
  { type: 'Keynote Presentation (In-Person)', title: "Exploring the healthcare professionals' experiences with patient's death", name: 'Ismat Mikky', designation: 'Bloomfield College of Montclair State University, United States' },
];

const fallbackPastGalleries = [
  { title: 'Public Health Conference 2025 | Singapore', href: '#' },
  { title: 'Public Health Conference 2024 | Singapore', href: '#' },
  { title: 'Public Health Conference 2023 | Singapore', href: '#' },
];

const fallbackReviewVideos = [
  { id: '4-rvi49hklA', title: 'Public Health Conference 2025 | Singapore' },
  { id: '4-rvi49hklA', title: 'Public Health Conference 2025 | Singapore' },
  { id: '4-rvi49hklA', title: 'Public Health Conference 2025 | Singapore' },
  { id: '4-rvi49hklA', title: 'Public Health Conference 2025 | Singapore' },
];

function parseDDMMYYYY(s: string): Date | null {
  if (!s) return null;
  const parts = s.split('-');
  if (parts.length !== 3) return null;
  const d = parts[0].length === 4
    ? new Date(`${parts[0]}-${parts[1]}-${parts[2]}T00:00:00`)
    : new Date(`${parts[2]}-${parts[1]}-${parts[0]}T00:00:00`);
  return isNaN(d.getTime()) ? null : d;
}

function formatDateRange(startDt: string, endDt: string): string {
  const start = parseDDMMYYYY(startDt);
  if (!start) return `${startDt} - ${endDt}`;
  const startMonth = start.toLocaleDateString('en-US', { month: 'long' });
  const startDay = start.getDate();
  const year = start.getFullYear();
  const end = parseDDMMYYYY(endDt);
  const endDay = end ? end.getDate() : startDay;
  return endDay !== startDay
    ? `${startMonth} ${startDay}-${endDay}, ${year}`
    : `${startMonth} ${startDay}, ${year}`;
}

interface Props {
  params?: Promise<{ year?: string }>;
}

export default async function PastEvents2025Page({ params }: Props) {
  const resolvedParams = params ? await params : {};
  const requestedYear = resolvedParams.year;
  const pastEvents = await getPastEvents();

  // Find event by year (from URL) or use most recent
  const event = requestedYear
    ? pastEvents?.find((e) => e.conf_year === requestedYear) ?? null
    : pastEvents?.[0] ?? null;
  if (requestedYear && !event) notFound();
  const useCms = !!event;

  const confTitle = event?.conference_short_name || 'International Public Health Conference';
  const prefixTitle = event?.prefix_title || '5th Edition of';
  const mainTitle = event?.main_title || 'International Public Health Conference';
  const dateRange = event ? formatDateRange(event.start_dt, event.end_dt) : 'March 24-26, 2025';
  const cityName = event?.city_name || 'Singapore';
  const overview = event?.short_descr || event?.past_descr || event?.overview || 'The <strong>5th Edition of\u00a0International Public Health Conference</strong> was successfully held as a hybrid event from <strong>March 24-26, 2025</strong>. This flexible format, blending in-person and virtual participation, enabled us to connect with a global audience. The conference brought together healthcare professionals worldwide to share research, exchange ideas, and collaborate on enhancing public health practices and patient care. It played a vital role in advancing the public health profession, identifying knowledge gaps, and promoting evidence-based strategies to elevate care quality.';

  // Speakers
  const cmsSpeakers = (event?.speakers ?? []).map((s) => ({
    name: s.name,
    institution: `${s.affiliation}, ${s.country}`,
    photo: toSpeakerPhoto(s.photo),
  }));
  const speakersList = cmsSpeakers.length > 0
    ? cmsSpeakers
    : dummySpeakers.slice(0, 8).map((s) => ({ ...s, photo: PLACEHOLDER.speaker }));

  // Committee
  const cmsCommittee = (event?.committee ?? []).map((c) => ({
    name: c.name,
    role: c.affiliation,
    country: c.country,
    photo: toSpeakerPhoto(c.photo),
  }));
  const committeeList = cmsCommittee.length > 0
    ? cmsCommittee
    : committeeMembers.slice(0, 5).map((m) => ({ ...m, photo: PLACEHOLDER.speaker }));

  // Program
  const cmsProgram = (event?.program ?? []).map((p) => ({
    type: p.presentation || 'Presentation',
    title: p.title || '',
    name: p.name,
    designation: `${p.affiliation}, ${p.country}`,
  }));
  const scientificProgram = cmsProgram.length > 0 ? cmsProgram : fallbackScientificProgram;

  // Gallery
  const cmsGallery = (event?.gallery ?? []).map((g) => ({
    title: g.title || g.alttitle || 'Conference Gallery',
    image: toS3Url(g.image),
  }));
  const galleryItems = cmsGallery.length > 0
    ? cmsGallery
    : fallbackGalleryItems.map((caption) => ({ title: caption, image: PLACEHOLDER.gallery }));

  // Gallery sidebar links from past events
  const pastGalleries = useCms && pastEvents && pastEvents.length > 0
    ? pastEvents.slice(0, 3).map((e) => ({
        title: `${e.conference_short_name || 'Public Health Conference'} ${e.conf_year} | ${e.city_name}`,
        href: e.gallery_link || '#',
        image: e.gallery.length > 0 ? toS3Url(e.gallery[0].image) : PLACEHOLDER.gallery,
      }))
    : fallbackPastGalleries.map((g) => ({ ...g, image: PLACEHOLDER.gallery }));

  // Videos
  const cmsVideos = (event?.videos ?? []).map((v) => ({
    id: extractYouTubeId(v.video_id),
    title: v.title,
  }));
  const reviewVideos = cmsVideos.length > 0 ? cmsVideos : fallbackReviewVideos;

  // Book & Program images/links
  const bookImg = event?.book_img ? toS3Url(event.book_img) : PLACEHOLDER.gallery;
  const bookPdf = event?.book_pdf || event?.book_link || '#';
  const programImg = event?.program_img ? toS3Url(event.program_img) : PLACEHOLDER.gallery;
  const programPdf = event?.program_pdf || event?.program_link || '#';
  const galleryLink = event?.gallery_link || '#';

  return (
    <>
      <PageBanner
        title={`${confTitle} ${event?.conf_year || '2025'} | ${cityName}`}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: `${confTitle} ${event?.conf_year || '2025'} | ${cityName}` },
        ]}
      />

      <section className="p-0 border-top">
        <div className="container">
          <div className="row">
            <div className="col-md-12 text-center">
              <div className="past-event-titel">
                <div className="event-titel_info">
                  <h3> {prefixTitle} </h3>
                  <h1>{mainTitle} </h1>
                  <div className="event-info"> {dateRange} | {cityName} </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="container">
          <div className="row m-t-30 m-b-40 boxes">
            {/* Left sidebar - Event Book & Program */}
            <div className="col-md-3 col-sm-12 col-xs-12 box-1">
              <div className="past-event-aside">
                <div className="end-event-books center">
                  <ul>
                    <h4 className="text-center"> Event Book </h4>
                    <li className="m-b-20">
                      <div className="image">
                        <Link href={bookPdf} title={`${confTitle} | ${cityName} Book`} target="_blank" rel="noopener noreferrer">
                          <img src={bookImg} className="center" alt={`${confTitle} | ${cityName} Event Book`} />
                        </Link>
                      </div>
                      <div className="booklink">
                        <Link href={bookPdf} title={`${confTitle} | ${cityName} Book`} target="_blank" rel="noopener noreferrer"> Download&nbsp;Book </Link>
                      </div>
                    </li>

                    <h4 className="text-center"> Event program </h4>
                    <li className="m-b-20">
                      <div className="image">
                        <Link href={programPdf} title={`${confTitle} | ${cityName} Program`} target="_blank" rel="noopener noreferrer">
                          <img src={programImg} alt={`${confTitle} | ${cityName} Program`} />
                        </Link>
                      </div>
                      <div className="programlink">
                        <Link href={programPdf} title={`${confTitle} | ${cityName} Program`} target="_blank" rel="noopener noreferrer"> Download&nbsp;Program </Link>
                      </div>
                    </li>
                  </ul>
                </div>

                <div className="past-program">
                  <h4 className="text-center"> Scientific Program </h4>
                  <div className="comments">
                    {scientificProgram.map((item, index) => (
                      <div className="comment border-bottom" key={index}>
                        <div className="text">
                          <div className="point">{item.type}</div>
                          <div className="text_holder">
                            <h5>Title : <Link href="#" title={item.title} className="title-link">{item.title}</Link></h5>
                          </div>
                          <h5 className="name"> {item.name}, <span className="designation"> {item.designation} </span> </h5>
                        </div>
                      </div>
                    ))}
                    <div className="row m-t-10">
                      <div className="text-center">
                        <Link href={programPdf} target="_blank" rel="noopener noreferrer" title={`${event?.conf_year || '2025'} Program`} className="btn past-btn-dark"> View All Program </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Center content - About, Committee, Speakers */}
            <div className="col-md-6 col-sm-12 col-xs-12 box-2">
              <div className="about-past-events">
                <div>
                  <h2 className="text-b-color text-left"> About </h2>
                  <p style={{ textAlign: 'justify' }} dangerouslySetInnerHTML={{ __html: overview }} />
                </div>

                <div className="past-event-members">
                  <div className="heading whiteBg_heading m-b-20">
                    <h2 className="text-left"> Scientific Committee Members </h2>
                  </div>
                  <div className="row team-members team-members-shadow m-b-10">
                    {committeeList.slice(0, 5).map((member, index) => (
                      <div className="col-md-4 col-sm-4 col-xs-6 home-sc" key={index}>
                        <div className="team-member">
                          <div className="team-image">
                            <img src={member.photo} title={member.name} alt={`Speaker at ${confTitle} ${event?.conf_year || '2025'} - ${member.name}`} />
                          </div>
                          <div className="team-desc">
                            <h3><Link href="#" title={member.name}>{member.name}</Link></h3>
                            <span>{member.role}, {member.country}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="row">
                    <div className="text-center">
                      <Link href="#" target="_blank" rel="noopener noreferrer" title={`${event?.conf_year || '2025'} Scientific Committee Members`} className="btn past-btn-outline"> View All Members</Link>
                    </div>
                  </div>
                </div>

                <div className="past-event-speakers">
                  <div className="row team-members speakers_home m-t-40">
                    <div className="heading m-b-20">
                      <h3 className="text-b-color">Speakers</h3>
                    </div>
                    {speakersList.slice(0, 8).map((speaker, index) => (
                      <div className="col-md-3 col-xs-6" key={index}>
                        <div className="team-member">
                          <div className="team-image">
                            <img src={speaker.photo} title={speaker.name} alt={`Speaker at ${confTitle} ${event?.conf_year || '2025'} - ${speaker.name}`} />
                          </div>
                          <div className="team-desc">
                            <h3><Link href="#" title={speaker.name}>{speaker.name}</Link></h3>
                            <span>{speaker.institution}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="row m-t-20">
                    <div className="text-center">
                      <Link href="#" target="_blank" rel="noopener noreferrer" title={`${event?.conf_year || '2025'} Speakers`} className="btn past-btn-dark"> View All Speakers </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right sidebar - Gallery & Reviews */}
            <div className="col-md-3 col-sm-12 col-xs-12 box-3">
              <div className="past-event-aside">
                <div className="past-event-gallery">
                  <h4 className="text-center"> Gallery </h4>
                  {pastGalleries.map((gallery, index) => (
                    <div className="photo-box" key={index}>
                      <Link href={gallery.href} target="_blank" rel="noopener noreferrer" title={gallery.title}>
                        <img src={gallery.image} title={gallery.title} alt="Public Health Conferences" />
                      </Link>
                      <div className="photo__title">
                        {gallery.title}
                      </div>
                    </div>
                  ))}
                  <div className="row m-t-10">
                    <div className="text-center">
                      <Link href={galleryLink} target="_blank" rel="noopener noreferrer" title={`${event?.conf_year || '2025'} Gallery`} className="btn past-btn-dark"> View All Gallery </Link>
                    </div>
                  </div>
                </div>

                <div className="past-event-reviews">
                  <h4 className="text-center"> Reviews </h4>
                  {reviewVideos.map((video, index) => (
                    <div className="video-box" key={index}>
                      <a className="video-thumbnail" href={`https://www.youtube.com/watch?v=${video.id}`} title={video.title}>
                        <img src={`https://img.youtube.com/vi/${video.id}/hqdefault.jpg`} title={video.title} alt={video.title} />
                        <i className="fa fa-play-circle-o"></i>
                      </a>
                      <div className="video__title">
                        {video.title}
                      </div>
                    </div>
                  ))}
                  <div className="row m-t-10">
                    <div className="text-center">
                      <Link href="#" target="_blank" rel="noopener noreferrer" title={`${event?.conf_year || '2025'} Reviews`} className="btn past-btn-dark"> View All Reviews </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery Grid Section */}
      <section id="section4" className="p-t-20 p-b-20">
        <div className="container">
          <div className="row col-md-12 p-t-20">
          </div>

          <div className="grid-layout grid-4-columns grid-loaded" data-item="grid-item" data-margin="30" data-lightbox="gallery">
            {galleryItems.map((item, index) => (
              <div className="grid-item img-zoom" key={index}>
                <a title={item.title} data-lightbox="gallery-item" href={item.image}>
                  <img src={item.image} alt="Public Health Conferences" />
                </a>
                <div className="gallery__info">
                  <h3>{item.title} </h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <PageJsonLd
        pathname={requestedYear ? `/${requestedYear}` : '/past-events-2025'}
        title={requestedYear ? `${requestedYear} Edition` : 'Past Events'}
        breadcrumbTitle={requestedYear ? `${requestedYear} Edition` : 'Past Events'}
        confYear={requestedYear}
      />
    </>
  );
}
