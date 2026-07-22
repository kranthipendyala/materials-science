import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageBanner from '@/components/PageBanner';
import PageJsonLd from '@/components/PageJsonLd';
import { PLACEHOLDER, speakers as dummySpeakers, committeeMembers } from '@/lib/dummy-data';
import { getCmsSpeakers, getPastEvents, getConferenceData, toSpeakerPhoto, toS3Url, extractYouTubeId, toSlug } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData().catch(() => null);
  const confName = conf?.shortname || '';
  return buildMetadata({
    title: `Past Event 2025${confName ? ` | ${confName}` : ''}`,
    description: `View the 2025 past edition of the International Conference on Materials Science and Engineering.`,
    canonical: '/past-events-2025',
    schemaCode: conf?.schema_code,
  });
}

const fallbackPastGalleries = [
  { title: 'International Conference on Materials Science and Engineering 2025 | Singapore', href: '#' },
  { title: 'International Conference on Materials Science and Engineering 2024 | Singapore', href: '#' },
  { title: 'International Conference on Materials Science and Engineering 2023 | Singapore', href: '#' },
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
  const [pastEvents, speakersData] = await Promise.all([
    getPastEvents(),
    getCmsSpeakers({ view: 'list' }).catch(() => null),
  ]);

  // Find event by year (from URL) or use most recent
  const event = requestedYear
    ? pastEvents?.find((e) => e.conf_year === requestedYear) ?? null
    : pastEvents?.[0] ?? null;
  if (requestedYear && !event) notFound();
  const useCms = !!event;

  const confTitle = event?.conference_short_name || 'International Conference on Materials Science and Engineering';
  const prefixTitle = event?.prefix_title || '9th Edition of';
  const mainTitle = event?.main_title || 'International Conference on Materials Science and Engineering';
  const dateRange = event ? formatDateRange(event.start_dt, event.end_dt) : 'March 24-26, 2025';
  const cityName = event?.city_name || 'Singapore';
  const overview = event?.short_descr || event?.past_descr || event?.overview || 'The <strong>9th Edition of\u00a0International Conference on Materials Science and Engineering</strong> was successfully held as a hybrid event from <strong>March 24-26, 2025</strong>. This flexible format, blending in-person and virtual participation, enabled us to connect with a global audience. The conference brought together researchers, scientists, and industry professionals worldwide to share research, exchange ideas, and collaborate on enhancing materials science and engineering practice. It played a vital role in advancing the materials science profession, identifying knowledge gaps, and promoting evidence-based strategies to elevate research quality.';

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

  // Speakers — exclude anyone already shown in the committee list
  const committeeSpeakerIds = new Set((event?.committee ?? []).map((c) => c.speaker_id));
  const cmsSpeakers = (event?.speakers ?? [])
    .filter((s) => !committeeSpeakerIds.has(s.speaker_id))
    .map((s) => ({
      name: s.name,
      institution: `${s.affiliation}, ${s.country}`,
      photo: toSpeakerPhoto(s.photo),
    }));
  const speakersList = cmsSpeakers.length > 0
    ? cmsSpeakers
    : dummySpeakers.slice(0, 8).map((s) => ({ ...s, photo: PLACEHOLDER.speaker }));

  const pageYear = event?.conf_year || requestedYear || '2025';

  // Program — drive from the speakers endpoint's program_editions (same
  // source as /program/scientific-program/[year]) so the sidebar matches
  // the full program page and stays populated even on years where the
  // past-events endpoint's `event.program` array is empty (e.g. 2022).
  // Sort by priority, dedupe on (speaker_id, title), cap at 5.
  const seenProgram = new Set<string>();
  const scientificProgram = (speakersData?.speakers ?? [])
    .flatMap((s) =>
      (s.program_editions ?? [])
        .filter((pe) => pe.conf_year === pageYear && pe.status === 1 && pe.title)
        .map((pe) => ({ speaker: s, program: pe }))
    )
    .sort((a, b) => (a.program.priority ?? 0) - (b.program.priority ?? 0))
    .filter(({ speaker: s, program: pe }) => {
      const key = `${s.speaker_id}|${(pe.title || '').trim().toLowerCase()}`;
      if (seenProgram.has(key)) return false;
      seenProgram.add(key);
      return true;
    })
    .slice(0, 5)
    .map(({ speaker: s, program: pe }) => ({
      type: pe.presentation?.trim() || 'Presentation',
      title: pe.title || '',
      name: s.name,
      designation: [s.affiliation, s.country].filter(Boolean).join(', '),
    }));

  // Gallery sidebar links — every active edition that has any gallery photos
  // (matches /gallery index filter so the same years appear in both places)
  const seenYears = new Set<string>();
  const pastGalleries = useCms && pastEvents && pastEvents.length > 0
    ? pastEvents
        .filter((e) => {
          if (e.status !== 1) return false;
          if (!e.gallery || e.gallery.length === 0) return false;
          if (seenYears.has(e.conf_year)) return false;
          seenYears.add(e.conf_year);
          return true;
        })
        .map((e) => {
          const shortName = e.conference_short_name || 'International Conference on Materials Science and Engineering';
          const label = shortName.includes(e.conf_year) ? shortName : `${shortName} ${e.conf_year}`;
          const cover =
            e.gallery.find((g) => g.mark_banner === 1) ??
            e.gallery.find((g) => g.home_display === 1) ??
            e.gallery[0];
          return {
            title: `${label} | ${e.city_name}`,
            href: `/gallery/${e.conf_year}`,
            image: toS3Url(cover.image),
          };
        })
    : fallbackPastGalleries.map((g) => ({ ...g, image: PLACEHOLDER.gallery }));

  // Videos — only show this edition's videos; hide the section if none exist
  const reviewVideos = (event?.videos ?? [])
    .filter((v) => v.status === 1)
    .map((v) => ({
      id: extractYouTubeId(v.video_id),
      title: v.title,
    }));

  // Book & Program images/links
  const bookImg = event?.book_img ? toS3Url(event.book_img) : PLACEHOLDER.gallery;
  const bookPdf = event?.book_pdf || event?.book_link || '#';
  const programImg = event?.program_img ? toS3Url(event.program_img) : PLACEHOLDER.gallery;
  const programPdf = event?.program_pdf || event?.program_link || '#';
  const galleryLink = '/gallery';

  const bannerLabel = `${confTitle.includes(pageYear) ? confTitle : `${confTitle} ${pageYear}`} | ${cityName}`;

  return (
    <>
      <PageBanner
        title={bannerLabel}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: bannerLabel },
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

                {scientificProgram.length > 0 && (
                  <div className="past-program">
                    <h4 className="text-center"> Scientific Program </h4>
                    <div className="comments">
                      {scientificProgram.map((item, index) => (
                        <div className="comment border-bottom" key={index}>
                          <div className="text">
                            <div className="point">{item.type}</div>
                            <div className="text_holder">
                              <h5>Title : {item.title ? (<Link href={`/program/scientific-program/${pageYear}/${toSlug(item.title)}`} title={item.title} className="title-link">{item.title}</Link>) : (<span className="title-link">{item.title}</span>)}</h5>
                            </div>
                            <h5 className="name"> {item.name}, <span className="designation"> {item.designation} </span> </h5>
                          </div>
                        </div>
                      ))}
                      <div className="row m-t-10">
                        <div className="text-center">
                          <Link href={`/program/scientific-program/${pageYear}`} title={`${pageYear} Program`} className="btn past-btn-dark"> View All Program </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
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
                            <h3><Link href={`/speaker/${toSlug(member.name)}`} title={member.name}>{member.name}</Link></h3>
                            <span>{member.role}, {member.country}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="row">
                    <div className="text-center">
                      <Link href={`/scientific-committee/${pageYear}`} title={`${pageYear} Scientific Committee Members`} className="btn past-btn-outline"> View All Members</Link>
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
                            <h3><Link href={`/speaker/${toSlug(speaker.name)}`} title={speaker.name}>{speaker.name}</Link></h3>
                            <span>{speaker.institution}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="row m-t-20">
                    <div className="text-center">
                      <Link href={`/speakers/${pageYear}`} title={`${pageYear} Speakers`} className="btn past-btn-dark"> View All Speakers </Link>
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
                      <Link href={gallery.href} title={gallery.title}>
                        <img src={gallery.image} title={gallery.title} alt="International Conference on Materials Science and Engineerings" />
                      </Link>
                      <div className="photo__title">
                        {gallery.title}
                      </div>
                    </div>
                  ))}
                  <div className="row m-t-10">
                    <div className="text-center">
                      <Link href={galleryLink} title="View All Gallery" className="btn past-btn-dark"> View All Gallery </Link>
                    </div>
                  </div>
                </div>

                {reviewVideos.length > 0 && (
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
                        <Link href="/video-gallery" title={`${pageYear} Reviews`} className="btn past-btn-dark"> View All Reviews </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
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
