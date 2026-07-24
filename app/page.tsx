import type { Metadata } from 'next';
import { buildPageMetadata, normalizeJsonLdString, stripGraphOrganization } from '@/lib/seo';
import { PLACEHOLDER, sessions as dummySessions, scheduleData as dummySchedule } from '@/lib/dummy-data';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'home',
    canonical: '/',
    fallbackTitle: 'Materials Science Conferences 2027 | Singapore Materials Science Conference',
    fallbackDescription: 'Materials Science Conferences 2027 (ICMSE 2027) is a leading Materials Science conference in the Asia Pacific Region, held March 18-20, 2027 in Singapore and virtually.',
    fallbackKeywords: 'Materials Science Conferences 2027, Materials Science Conference, Materials Conferences, ICMSE 2027, Singapore Materials Science Conference',
  });
}
import { getConferenceData, getCmsSpeakers, getScientificSessions, getPastEvents, getInformationPages, getEditions, toSpeakerPhoto, toS3Url, extractYouTubeId, toSlug, toRelativePath, toWebPSiblingUrl } from '@/lib/cms';
import S3Image from '@/components/S3Image';
import { withBase } from '@/lib/basePath';
import SignUpForm from '@/components/SignUpForm';
import PastConferences from '@/components/PastConferences';
import ScheduleTabs from '@/components/ScheduleTabs';
import GetInTouchForm from '@/components/GetInTouchForm';
import VideoCarousel from '@/components/VideoCarousel';
import PhotoGallery from '@/components/PhotoGallery';
import TestimonialSlider from '@/components/TestimonialSlider';
import FlashBar from '@/components/FlashBar';

export default async function HomePage() {
  const [confData, speakersData, sessionsData, pastEvents, infoPages, editionsData] = await Promise.all([
    getConferenceData(),
    getCmsSpeakers({ view: 'list' }),
    getScientificSessions({ view: 'list' }),
    getPastEvents(),
    getInformationPages(),
    getEditions(),
  ]);

  const latest = confData?.conferences?.find(c => c.is_latest);
  const pcId = confData?.pc_id ?? 228;
  const conferenceId = latest?.conference_id ?? 0;

  // --- Speakers (CURRENT edition, home_display=1; hide unless >6) ---
  const latestYear = latest?.conf_year;
  const currentEditionSpeakers = speakersData?.speakers
    ?.filter(s => s.is_speaker === true && s.speaker_editions?.some(
      e => e.conf_year === latestYear && e.status === 1 && e.home_display === 1
    ))
    .sort((a, b) => {
      const aEdition = a.speaker_editions?.find(e => e.conf_year === latestYear);
      const bEdition = b.speaker_editions?.find(e => e.conf_year === latestYear);
      return (aEdition?.home_priority ?? aEdition?.priority ?? 0) - (bEdition?.home_priority ?? bEdition?.priority ?? 0);
    }) ?? [];
  const speakersList = currentEditionSpeakers.map(s => ({
    name: s.name,
    affiliation: s.affiliation,
    country: s.country,
    photo: toSpeakerPhoto(s.photo),
    href: withBase(`/speaker/${toSlug(s.name)}`),
  }));

  // --- Committee (CURRENT edition only; home_display=1; hide section if none) ---
  const currentEditionCommittee = speakersData?.speakers
    ?.filter(s => s.is_committee === true && s.committee_editions?.some(
      e => e.conf_year === latestYear && e.status === 1 && e.home_display === 1
    ))
    .sort((a, b) => {
      const aEdition = a.committee_editions?.find(e => e.conf_year === latestYear);
      const bEdition = b.committee_editions?.find(e => e.conf_year === latestYear);
      return (aEdition?.home_priority ?? aEdition?.priority ?? 0) - (bEdition?.home_priority ?? bEdition?.priority ?? 0);
    }) ?? [];
  const committeeList = currentEditionCommittee.map(m => ({
    name: m.name,
    affiliation: m.affiliation,
    country: m.country,
    photo: toSpeakerPhoto(m.photo),
    href: withBase(`/speaker/${toSlug(m.name)}`),
  }));

  // --- Sessions ---
  const cmsSessions = sessionsData?.sessions
    // home list: flagged for home AND for the sessions listing (exclude keyword pages)
    ?.filter(s => s.status === 1 && s.home_display === 1 && s.sessions_page === 1)
    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0)) ?? [];
  const sessionsList = cmsSessions.length > 0 ? cmsSessions : dummySessions;

  // --- Testimonials (API only; hide section if none) ---
  const testimonialsList = (speakersData?.speakers ?? [])
    .filter((s) => s.testimonial_home === 1 && s.testimonial && s.testimonial.trim() !== "")
    .map((s) => ({
      name: s.name,
      institution: s.affiliation,
      country: s.country,
      slug: toSlug(s.name),
      quote: s.testimonial,
      photo: toSpeakerPhoto(s.photo),
    }));

  // --- Banners ---
  const rawBanners = confData?.web_banner;
  let parsedBanners: string[] = [];
  if (typeof rawBanners === 'string') {
    try {
      const parsed = JSON.parse(rawBanners);
      parsedBanners = Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      parsedBanners = [rawBanners];
    }
  } else if (Array.isArray(rawBanners)) {
    parsedBanners = rawBanners;
  }
  const bannerUrls = parsedBanners.map(b => toS3Url(b));
  if (bannerUrls.length === 0) {
    const fallback = latest?.event_banner_image ? toS3Url(latest.event_banner_image) : null;
    if (fallback) bannerUrls.push(fallback);
    else bannerUrls.push(PLACEHOLDER.banner1, PLACEHOLDER.banner2);
  }

  // --- About section (from editions API) ---
  const shortname = confData?.shortname ?? 'ICMSE';
  const confYear = latest?.conf_year ?? '2027';
  const eventMode = latest?.event_mode ?? 'Hybrid Event';
  const aboutHeading = `About ${shortname.toUpperCase()} ${confYear} | ${eventMode.toUpperCase()}`;
  const editionsList = editionsData?.editions ?? [];
  const currentEdition =
    editionsList.find(e => e.conf_year === String(confYear)) ??
    [...editionsList].sort((a, b) => Number(b.conf_year) - Number(a.conf_year))[0];
  const aboutUsHtml = currentEdition?.about_us?.trim() || latest?.about_us?.trim();

  // --- Schedule ---
  function formatDayDate(startIso: string, dayOffset: number): string {
    const d = new Date(startIso + "T00:00:00");
    d.setDate(d.getDate() + dayOffset);
    return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  }

  const schedule = confData?.schedule;
  const scheduleType = confData?.schedule_type ?? 3;
  const scheduleDays: { label: string; date: string; items: { time: string; event: string }[] }[] = [];

  if (schedule && latest?.start_date_iso) {
    const dayKeys = ["day1", "day2", "day3"] as const;
    for (let i = 0; i < scheduleType && i < dayKeys.length; i++) {
      const dayItems = schedule[dayKeys[i]] ?? [];
      const activeItems = dayItems
        .filter(s => s.status === 1)
        .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0))
        .map(s => ({ time: s.event_time, event: s.event_session }));
      if (activeItems.length > 0) {
        scheduleDays.push({
          label: `Day-0${i + 1}`,
          date: formatDayDate(latest.start_date_iso, i),
          items: activeItems,
        });
      }
    }
  }

  // Fallback to dummy if no CMS schedule
  if (scheduleDays.length === 0) {
    scheduleDays.push(
      { label: "Day-01", date: "March 18, 2027", items: dummySchedule.day1.map(i => ({ time: i.time, event: i.event })) },
      { label: "Day-02", date: "March 19, 2027", items: dummySchedule.day2.map(i => ({ time: i.time, event: i.event })) },
      { label: "Day-03", date: "March 20, 2027", items: dummySchedule.day3.map(i => ({ time: i.time, event: i.event })) },
    );
  }

  // --- Important dates ---
  const deadlineDates = infoPages?.deadline_dates;

  // --- Past conferences ---
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  /** Format "DD-MM-YYYY" start & end as e.g. "March 15-17, 2027" or "March 29-April 2, 2026" */
  function formatDateRange(startStr: string, endStr: string): string {
    const [dS, mS, yS] = startStr.split('-').map(Number);
    const [dE, mE, yE] = endStr.split('-').map(Number);
    if (!dS || !mS || !yS) return `${startStr} - ${endStr}`;
    const monthStart = MONTHS[mS - 1];
    const monthEnd = MONTHS[mE - 1];
    if (mS === mE && yS === yE) return `${monthStart} ${dS}-${dE}, ${yS}`;
    if (yS === yE) return `${monthStart} ${dS}-${monthEnd} ${dE}, ${yS}`;
    return `${monthStart} ${dS}, ${yS} - ${monthEnd} ${dE}, ${yE}`;
  }
  const sortedPastEvents = pastEvents && pastEvents.length > 0
    ? [...pastEvents].sort((a, b) => Number(b.conf_year) - Number(a.conf_year))
    : null;

  // Enrich each past event's committee/speakers/program from the full speakers API
  // (past-events API only returns a small subset; speakers API has the full data per edition)
  const pastConfs = sortedPastEvents?.map(pe => {
    const year = pe.conf_year;
    const committeeForYear = (speakersData?.speakers ?? [])
      .filter(s => s.is_committee && s.committee_editions?.some(e => e.conf_year === year && e.status === 1))
      .map(s => {
        const ed = s.committee_editions!.find(e => e.conf_year === year)!;
        return {
          id: s.speaker_id, speaker_id: s.speaker_id, name: s.name,
          affiliation: s.affiliation ?? '', country: s.country ?? '',
          page_url: '', priority: ed.priority ?? 0, status: ed.status,
        };
      });
    const speakersForYear = (speakersData?.speakers ?? [])
      .filter(s => s.is_speaker && s.speaker_editions?.some(e => e.conf_year === year && e.status === 1))
      .map(s => {
        const ed = s.speaker_editions!.find(e => e.conf_year === year)!;
        return {
          id: s.speaker_id, speaker_id: s.speaker_id, name: s.name,
          affiliation: s.affiliation ?? '', country: s.country ?? '',
          page_url: '', priority: ed.priority ?? 0, status: ed.status,
        };
      });
    const programForYear = (speakersData?.speakers ?? [])
      .filter(s => s.is_program && s.program_editions?.some(
        e => e.conf_year === year && e.status === 1 && /^poster/i.test(e.presentation ?? '')
      ))
      .map(s => {
        const ed = s.program_editions!.find(
          e => e.conf_year === year && e.status === 1 && /^poster/i.test(e.presentation ?? '')
        )!;
        return {
          id: s.speaker_id, speaker_id: s.speaker_id, name: s.name,
          affiliation: s.affiliation ?? '', country: s.country ?? '',
          page_url: '', priority: ed.priority ?? 0, status: ed.status,
        };
      });

    // Prefer enriched (full) lists; fall back to whatever past-events returned
    return {
      ...pe,
      committee: committeeForYear.length > 0 ? committeeForYear : pe.committee,
      speakers: speakersForYear.length > 0 ? speakersForYear : pe.speakers,
      program: programForYear.length > 0 ? programForYear : pe.program,
    };
  }) ?? null;

  // --- Past Edition Highlights: overall counts across ALL past editions (from speakers API) ---
  const allSpeakers = speakersData?.speakers ?? [];
  const pastSpeakerIds = new Set<number>();
  const pastCountries = new Set<string>();
  const pastAffiliations = new Set<string>();
  for (const s of allSpeakers) {
    const hasPastActiveEdition =
      s.speaker_editions?.some(e => e.status === 1 && e.conf_year !== latestYear) ||
      s.committee_editions?.some(e => e.status === 1 && e.conf_year !== latestYear);
    if (hasPastActiveEdition) {
      pastSpeakerIds.add(s.speaker_id);
      if (s.country) pastCountries.add(s.country);
      if (s.affiliation) pastAffiliations.add(s.affiliation);
    }
  }
  const totalPastSpeakers = pastSpeakerIds.size;
  const totalPastCountries = pastCountries.size;
  const totalPastUniversities = pastAffiliations.size;

  // --- Photo gallery from past events (matches /gallery overview page) ---
  const galleryEvents = pastConfs?.filter(
    pe => pe.status === 1 && pe.gallery && pe.gallery.length > 0
  ) ?? [];

  // --- Flash links (home page only) ---
  const flashLinks = confData?.common_links?.flash?.filter(l => l.status === 1 && l.home_display === 1) ?? [];

  // --- Quick Links (home page only) ---
  const quickLinks = confData?.common_links?.quick
    ?.filter(l => l.status === 1 && l.home_display === 1)
    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0)) ?? [];

  // --- Videos from past events ---
  const videoItems = pastConfs?.flatMap(pe => pe.videos?.filter(v => v.status === 1 && v.home_display === 1) ?? []) ?? [];

  // --- Media Partners (from primary conference `ads[]` feed; renders only when populated) ---
  const mediaPartners = (confData?.ads ?? [])
    .filter(a => a.cat_name === "Media Partners" && a.status === 1)
    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));

  return (
    <>
      {/* LCP preload: emit a high-priority preload link for the first banner so
          the browser starts fetching the LCP image ahead of CSS/fonts. Prefer
          the .webp sibling when available (smaller, modern-browser default);
          fall back to the original jpg/png for any S3 URL we didn't generate
          a webp for. Next.js auto-hoists <link rel="preload"> tags to <head>. */}
      {bannerUrls[0] && (
        toWebPSiblingUrl(bannerUrls[0]) ? (
          <link
            rel="preload"
            as="image"
            href={toWebPSiblingUrl(bannerUrls[0])!}
            type="image/webp"
            fetchPriority="high"
          />
        ) : (
          <link
            rel="preload"
            as="image"
            href={bannerUrls[0]}
            fetchPriority="high"
          />
        )
      )}
      <FlashBar flashLinks={flashLinks} />
      {/* SLIDER */}
      <section className="no-padding m-t-20 m-b-20 m-margin-0">
        <div className="container p-0 m-padding-0">
          <div className="col-md-8 p-l-0 p-r-0 banner-arrows">
            <div className="carousel boxed-slider arrows-visibile" data-items="1">
              {bannerUrls.map((url, i) => (
                <div className="owl-bg-img" key={i}>
                  <S3Image
                    src={url}
                    alt={`${shortname.toUpperCase()} ${confYear} ${eventMode} — Banner ${i + 1}`}
                    className="img-responsive"
                    width={883}
                    height={470}
                    {...(i === 0
                      ? { fetchPriority: 'high', loading: 'eager', decoding: 'async' as const }
                      : { loading: 'lazy' as const, decoding: 'async' as const })}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="col-md-4 col-xs-12 col-sm-12 p-l-0 p-r-0">
            <div className="slider_text_box">
              <div className="text-left">
                <h2>
                  Register <span style={{ color: '#ff6410' }}>Early &amp; Save</span>
                  <br />
                  Submit Your Abstract !
                </h2>
              </div>
              <div className="quickLinks">
                <h2>- Quick Links -</h2>
                {quickLinks.map((link) => {
                  const raw = link.slink || link.page_url || '#';
                  const href = confData?.url_link ? toRelativePath(raw, confData.url_link) : raw;
                  const isExternal = /^https?:\/\//i.test(href);
                  // Raw <a>: Next doesn't auto-prefix basePath. Internal
                  // root-relative paths need withBase; leave external URLs and
                  // "#" anchors untouched.
                  const finalHref = !isExternal && href.startsWith('/') ? withBase(href) : href;
                  const openInNewTab = link.target === '_blank' || isExternal;
                  return (
                    <a
                      key={link.link_id}
                      href={finalHref}
                      title={link.title}
                      className="btn btn-light btn-creative btn-icon-holder btn-shadow btn-light-hover"
                      {...(openInNewTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      {link.title} <i className="fa fa-arrow-right"></i>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT */}
      <section className="p-t-0 p-b-0">
        <div className="container">
          <div className="row">
            <div className="col-md-12 about-box p-20 p-t-20">
              <div className="heading whiteBg_heading m-b-10 text-left">
                <h2>{aboutHeading}</h2>
              </div>
              {aboutUsHtml ? (
                <div
                  style={{ textAlign: 'justify' }}
                  suppressHydrationWarning
                  dangerouslySetInnerHTML={{ __html: aboutUsHtml }}
                />
              ) : (
                <>
                  <p style={{ textAlign: 'justify' }}>
                    We are pleased to invite you to the <strong>10th Edition of the International Conference
                    on Materials Science and Engineering</strong>, set to take place from <strong>March 18-20, 2027</strong>, in{' '}
                    <strong>Singapore</strong> and <strong>Virtually</strong>. Focused on the theme{' '}
                    <strong><em>&ldquo;Innovations in Materials Science and Engineering for Future
                    Technologies&rdquo;</em></strong>, this conference will provide a global stage for materials
                    scientists and engineers to explore new developments, share research, and engage in
                    meaningful conversations that advance materials innovation across industry and academia.
                  </p>
                  <p style={{ textAlign: 'justify' }}>
                    Bringing together materials scientists, engineers, researchers, industry professionals,
                    innovators, and students, this event will serve as a vital platform for
                    professional development and knowledge exchange.
                  </p>
                  <p style={{ textAlign: 'justify' }}>
                    Sessions will cover a broad spectrum of topics, including nanomaterials, biomaterials,
                    polymer science, advanced composites, electronic and magnetic materials, energy
                    materials, sustainable materials, metallurgy, and materials characterization
                    techniques.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Scientific Sessions + Signup */}
          <div className="row">
            <div className="col-md-8 p-20 p-t-20">
              <div className="scientific_bg">
                <div className="scientific">
                  <div className="heading whiteBg_heading p-t-10 m-t-10 m-b-10 text-left">
                    <h2>Scientific Sessions</h2>
                  </div>
                  <ul className="list-icon list-icon-check">
                    {sessionsList.map((session) => {
                      const slug = ('page_url' in session && session.page_url) || toSlug(session.title);
                      return (
                        <li key={session.title}>
                          <a href={withBase(`/program/scientific-sessions/${slug}`)} title={session.title}>{session.title}</a>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="clearfix"></div>
                  <div className="text-left m-t-20 m-l-10">
                    <a href={withBase("/submit-abstract")} className="btn btn-dark-theme">
                      Submit Abstract <i className="fa fa-arrow-right"></i>
                    </a>
                    <a href={withBase("/program/scientific-sessions")} className="btn btn-dark">
                      View All Sessions <i className="fa fa-arrow-right"></i>
                    </a>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-md-4 p-20 p-t-20">
              <div className="m-t-10">
                <h3 className="m-b-0" style={{ fontSize: '24px' }}>SIGN UP FOR UPDATES </h3>
                <p className="m-b-0" style={{ fontSize: '13px' }}>
                  Get news, updates, and more from the Conference.
                </p>
                <SignUpForm pcId={pcId} conferenceId={conferenceId} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scientific Committee Members */}
      {committeeList.length > 0 && (
        <section className="p-t-0 p-b-0">
          <div className="container p-t-20 p-b-20">
            <div className="heading whiteBg_heading m-b-20">
              <h2>Scientific Committee Members</h2>
            </div>
            <div className="row team-members team-members-shadow m-b-10 col-container-members">
              {committeeList.slice(0, 4).map((member, i) => (
                <div key={i} className="col-md-3 col-sm-4 col-xs-6 home-sc col-members">
                  <div className="team-member">
                    <div className="team-image">
                      <S3Image src={member.photo} title={member.name} alt={`${member.name}, Speaker`} width={300} height={300} loading="lazy" decoding="async" />
                    </div>
                    <div className="team-desc">
                      <h3><a href={member.href} title={member.name}>{member.name}</a></h3>
                      <span>{member.affiliation}, {member.country}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="row">
              <div className="text-center">
                <a href={withBase(`/scientific-committee/${confYear}`)} className="btn btn-outline-theme">
                  View All Members
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SPEAKERS */}
      {speakersList.length > 6 && (
        <section id="section4" className="p-t-20 m-t-20 background-grey">
          <div className="container">
            <div className="heading m-b-20">
              <h3 className="text-b-color">Speakers</h3>
            </div>
            <div className="row team-members speakers_home m-b-10 col-container">
              {speakersList.slice(0, 6).map((speaker, i) => (
                <div key={i} className="col-md-2 col-sm-4 col-xs-6 col">
                  <div className="team-member">
                    <div className="team-image">
                      <S3Image src={speaker.photo} title={speaker.name} alt={`${speaker.name}, Speaker`} width={300} height={300} loading="lazy" decoding="async" />
                    </div>
                    <div className="team-desc">
                      <h3><a href={speaker.href} title={speaker.name}>{speaker.name}</a></h3>
                      <span>{speaker.affiliation}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {speakersList.length > 6 && (
              <div className="row team-members speakers_home m-b-10 col-container">
                {speakersList.slice(6, 12).map((speaker, i) => (
                  <div key={i} className="col-md-2 col-sm-4 col-xs-6 col">
                    <div className="team-member">
                      <div className="team-image">
                        <S3Image src={speaker.photo} title={speaker.name} alt={`${speaker.name}, Speaker`} width={300} height={300} loading="lazy" decoding="async" />
                      </div>
                      <div className="team-desc">
                        <h3><a href={speaker.href} title={speaker.name}>{speaker.name}</a></h3>
                        <span>{speaker.affiliation}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="row">
              <div className="text-center">
                <a href={withBase("/speakers")} className="btn btn-dark-theme-2">
                  View All Speakers <i className="fa fa-arrow-right"></i>
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Accreditation */}
      <section className="p-t-0 p-b-20">
        <div className="container p-t-20 p-b-20">
          <div className="heading whiteBg_heading m-b-20">
            <h2>Accreditation</h2>
          </div>
          <div className="row">
            <div className="col-md-6 center">
              <div className="publishing_partner">
                <a href={withBase("/cpd-accreditation")}>
                  <picture>
                    <source type="image/webp" srcSet={withBase("/images/MCPN.webp")} />
                    <img src={withBase("/images/MCPN.png")} alt="MCPN Accreditation" width={540} height={185} loading="lazy" decoding="async" />
                  </picture>
                </a>
              </div>
              <div className="partner-links">
                <p>
                  For more details, <a href={withBase("/cpd-accreditation")} style={{ color: '#a4112b' }}>Click Here <i className="fa fa-angle-right"></i></a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Media Partners — driven by the primary conference `ads[]` feed
          (cat_name "Media Partners", status 1). Renders only when populated.
          image/link_url are absolute (S3/external) URLs — do NOT wrap in withBase. */}
      {mediaPartners.length > 0 && (
        <section className="p-t-0 p-b-20 background-white">
          <div className="container p-t-0 p-b-20">
            <div className="heading whiteBg_heading m-b-20">
              <h2>Media Partners</h2>
            </div>
            {/* Center the row and size each card by count so 1–2 partners
                don't sit hard-left; 3+ fall back to the 3-up grid. */}
            <div className="row" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
              {mediaPartners.map((partner) => (
                <div key={partner.ad_id} className={mediaPartners.length <= 2 ? "col-md-4 col-sm-6 col-xs-8" : "col-md-4 col-xs-6 col-sm-4"}>
                  <div className="sponsors_box">
                    <a href={partner.link_url} title={partner.title} target="_blank" rel="noopener noreferrer">
                      <img src={partner.image} alt={partner.title} className="img-responsive" loading="lazy" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Past Conferences */}
      <section className="p-t-20 p-b-20 background-grey">
        <div className="container p-t-0 p-b-20">
          <div className="row">
            <div className="col-md-8 col-sm-12 col-xs-12">
              <div className="past-success-box text-left">
                <div className="heading whiteBg_heading m-b-10 text-center">
                  <h2>Successful Past Conferences</h2>
                </div>
                <div style={{ overflowY: 'scroll', height: '300px' }}>
                  {pastConfs ? (
                    pastConfs.map((pe, i) => (
                      <div key={i} className="past-info-row">
                        <div className="title">
                          <span>{pe.conference_short_name}</span> | {formatDateRange(pe.start_dt, pe.end_dt)}
                        </div>
                        <div className="past-links">
                          <ul>
                            {pe.book_pdf && <li><a href={toS3Url(pe.book_pdf)} target="_blank" rel="noopener noreferrer">Book</a></li>}
                            {pe.program_pdf && <li><a href={toS3Url(pe.program_pdf)} target="_blank" rel="noopener noreferrer">Program</a></li>}
                            {(pe.gallery_link || (pe.gallery && pe.gallery.length > 0)) && (
                              <li>
                                <a
                                  href={pe.gallery_link || withBase(`/gallery/${pe.conf_year}`)}
                                  className="bg1"
                                  {...(pe.gallery_link ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                                >
                                  Gallery
                                </a>
                              </li>
                            )}
                            <li><a href={withBase(`/speakers/${pe.conf_year}`)} className="bg2">Speakers</a></li>
                          </ul>
                        </div>
                      </div>
                    ))
                  ) : (
                    ['Materials 2026', 'Materials 2025', 'Materials 2024', 'Materials 2023', 'Materials 2022'].map(
                      (conf, i) => (
                        <div key={i} className="past-info-row">
                          <div className="title">
                            <span>{conf}</span> | March 16-18, {2026 - i}
                          </div>
                          <div className="past-links">
                            <ul>
                              <li><a href="#">Book</a></li>
                              <li><a href="#">Program</a></li>
                              <li><a href="#" className="bg1">Gallery</a></li>
                              <li><a href="#" className="bg2">Speakers</a></li>
                            </ul>
                          </div>
                        </div>
                      )
                    )
                  )}
                </div>
              </div>
            </div>
            <div className="col-md-4 col-sm-12 col-xs-12 p-t-30">
              <div className="rectangle_1">
                <div className="heading whiteBg_heading m-b-10 text-center">
                  <h2 className="text-black">Past Edition Highlights</h2>
                </div>
                <div className="highlights-box">
                  <div className="icon">
                    <img src={PLACEHOLDER.speakerIcon} alt="Speakers" width={64} height={64} loading="lazy" decoding="async" />
                  </div>
                  <div className="text">
                    <span>{totalPastSpeakers > 0 ? `${totalPastSpeakers}+` : '286'}</span> Speakers Participated
                  </div>
                </div>
                <div className="highlights-box">
                  <div className="text">
                    <span>{totalPastCountries > 0 ? `${totalPastCountries}+` : '46'}</span> Countries Involved
                  </div>
                  <div className="icon">
                    <img src={PLACEHOLDER.countriesIcon} alt="Countries" width={64} height={64} loading="lazy" decoding="async" />
                  </div>
                </div>
                <div className="highlights-box">
                  <div className="icon">
                    <img src={PLACEHOLDER.universitiesIcon} alt="Universities" width={64} height={64} loading="lazy" decoding="async" />
                  </div>
                  <div className="text">
                    <span>{totalPastUniversities > 0 ? `${totalPastUniversities}+` : '236'}</span> Universities/Institutes
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Past Conference Information */}
      {pastConfs && pastConfs.length > 0 && (
        <PastConferences pastEvents={pastConfs} />
      )}

      {/* Conference Schedule */}
      <section className="p-t-40 p-b-40">
        <div className="container">
          <div className="row">
            <div className="col-md-7 col-sm-12 col-xs-12">
              <div className="heading whiteBg_heading m-b-20">
                <h2>Conference Schedule</h2>
              </div>
              <ScheduleTabs days={scheduleDays} />
            </div>
            <div className="col-md-5 col-sm-12 col-xs-12 p-20 p-t-0">
              <div className="inquiry-box-1">
                <div className="heading whiteBg_heading m-b-0">
                  <h2 className="text-left">Get in Touch Make Inquiry</h2>
                </div>
                <p className="text-center m-b-0">
                  Please feel free to contact us for any information, all the queries will be answered by the conference secretariat within 24 hrs.
                </p>
                <GetInTouchForm pcId={pcId} conferenceId={conferenceId} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Video Gallery */}
      <section className="p-0 section-skewed">
        <div className="container p-t-20 p-b-20">
          <div className="heading colorBg_heading m-b-20">
            <h2>Watch Past Conference Reviews</h2>
          </div>
          <VideoCarousel
            videos={
              videoItems.length > 0
                ? videoItems.map((v) => ({
                    id: extractYouTubeId(v.video_id),
                    title: v.title,
                  }))
                : [{ id: '4-rvi49hklA', title: 'Materials Science Conference 2026 | Singapore' }]
            }
          />
          <div className="text-center m-t-20">
            <a href={withBase("/video-gallery")} className="btn btn-outline-theme" style={{ borderColor: '#fff', color: '#fff' }}>MORE CONFERENCE REVIEWS</a>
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
                    const cover =
                      pe.gallery.find((g) => g.mark_banner === 1) ??
                      pe.gallery.find((g) => g.home_display === 1) ??
                      pe.gallery[0];
                    return {
                      year: String(pe.conf_year),
                      title: pe.conference_short_name,
                      location: Array.from(new Set([pe.city_name, pe.country_name].filter(Boolean))).join(', '),
                      image: toS3Url(cover.image),
                      href: pe.gallery_link || withBase(`/gallery/${pe.conf_year}`),
                      photoCount: pe.gallery.length,
                    };
                  })
                : ['2026', '2025', '2024'].map((year) => ({
                    year,
                    title: `International Conference on Materials Science and Engineering ${year}`,
                    location: 'Singapore',
                    image: PLACEHOLDER.gallery,
                    href: '#',
                  }))
            }
          />
          <div className="text-center m-t-20">
            <a href={withBase("/gallery")} className="btn btn-outline-theme" style={{ borderColor: '#fff', color: '#fff' }}>VIEW GALLERY</a>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {testimonialsList.length > 0 && (
        <section className="p-t-20 p-b-20">
          <div className="container">
            <div className="heading m-b-0">
              <h3 className="text-b-color">Testimonials</h3>
            </div>
            <TestimonialSlider items={testimonialsList} />
          </div>
        </section>
      )}
      {confData?.schema_code?.schema_code_json && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: stripGraphOrganization(normalizeJsonLdString(confData.schema_code.schema_code_json)) }}
        />
      )}
    </>
  );
}
