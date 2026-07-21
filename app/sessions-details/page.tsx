import type { Metadata } from 'next';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import PageJsonLd from '@/components/PageJsonLd';
import { getScientificSessions, getScientificSession, getCmsSpeakers, getConferenceData, toSpeakerPhoto, toSlug } from '@/lib/cms';
import { sessions as dummySessions } from '@/lib/dummy-data';
import { buildMetadata } from '@/lib/seo';
import { withBase } from '@/lib/basePath';
import { permanentRedirect } from 'next/navigation';

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData().catch(() => null);
  const confName = conf?.shortname || '';
  return buildMetadata({
    title: `Scientific Sessions${confName ? ` | ${confName}` : ''}`,
    description: 'Browse the scientific sessions for the International Conference on Materials Science and Engineering.',
    canonical: '/sessions-details',
    schemaCode: conf?.schema_code,
  });
}

interface Props {
  params?: Promise<{ slug?: string }>;
  searchParams?: Promise<{ slug?: string }>;
}

export default async function SessionsDetailsPage({ params, searchParams }: Props) {
  const [p, sp, sessionsData, speakersData, confData] = await Promise.all([
    params ? params : Promise.resolve({} as { slug?: string }),
    searchParams ? searchParams : Promise.resolve({} as { slug?: string }),
    // List view: sidebars only need titles/slugs, not full descriptions/bios.
    getScientificSessions({ view: 'list' }),
    getCmsSpeakers({ view: 'list' }),
    getConferenceData(),
  ]);
  const targetSlug = p.slug || sp.slug;
  const latest = confData?.conferences?.find(c => c.is_latest);
  const currentYear = latest?.conf_year;
  const editionShortName = latest?.conference_short_name ?? '';

  // Sessions list (sidebar) — slim (title + page_url). cmsSessions stays wide
  // (status===1) so the slug-lookup fallback and the unknown-slug guard below
  // still resolve keyword-only detail pages; the Related list narrows to
  // sessions_page only (keyword landing pages don't belong in the list).
  const cmsSessions = sessionsData?.sessions?.filter(s => s.status === 1) ?? [];
  const relatedCms = cmsSessions.filter(s => s.sessions_page === 1);
  const sessionsList = relatedCms.length > 0
    ? relatedCms.map(s => ({ title: s.title, href: s.page_url ? withBase(`/program/scientific-sessions/${s.page_url}`) : '#' }))
    : dummySessions.map(s => ({ title: s.title, href: '#' }));

  // Current session — fetch the full description by-slug (slim list has it
  // emptied). Falls back to the first session for the legacy no-slug route.
  const effectiveSlug = targetSlug || cmsSessions[0]?.page_url;
  const fetchedSession = effectiveSlug ? await getScientificSession(effectiveSlug) : null;

  // Deleted/unknown session slug: a specific /program/scientific-sessions/<slug>
  // was requested but that session no longer exists in the CMS (neither by-slug
  // nor in the active list) → 308 to the live Scientific Sessions listing,
  // instead of soft-404'ing onto the first session's content. The legacy
  // no-slug /sessions-details route is unaffected (it keeps the default).
  if (targetSlug && !fetchedSession && !cmsSessions.some(s => s.page_url === targetSlug)) {
    permanentRedirect('/program/scientific-sessions');
  }

  const currentSession = fetchedSession
    ?? cmsSessions.find(s => s.page_url === effectiveSlug)
    ?? cmsSessions[0];

  // Tags — split CMS string on pipe (CMS convention) or comma, trim, drop blanks/dupes
  const seenTags = new Set<string>();
  const tagsList = (currentSession?.tags || '')
    .split(/[|,]/)
    .map(t => t.trim())
    .filter(t => {
      if (!t) return false;
      const key = t.toLowerCase();
      if (seenTags.has(key)) return false;
      seenTags.add(key);
      return true;
    });

  // Committee members — current year, home_display=1, ordered by home_priority
  const committeeList = (speakersData?.speakers ?? [])
    .filter(s => s.is_committee === true && s.committee_editions?.some(
      e => e.conf_year === currentYear && e.status === 1 && e.home_display === 1
    ))
    .sort((a, b) => {
      const ae = a.committee_editions?.find(e => e.conf_year === currentYear);
      const be = b.committee_editions?.find(e => e.conf_year === currentYear);
      return (ae?.home_priority ?? ae?.priority ?? 0) - (be?.home_priority ?? be?.priority ?? 0);
    })
    .slice(0, 3)
    .map(m => ({
      name: m.name,
      role: m.affiliation || '',
      country: m.country || '',
      photo: toSpeakerPhoto(m.photo),
      href: withBase(`/speaker/${toSlug(m.name)}`),
    }));

  // Speakers — current year, home_display=1, ordered by home_priority
  const speakersList = (speakersData?.speakers ?? [])
    .filter(s => s.is_speaker === true && s.speaker_editions?.some(
      e => e.conf_year === currentYear && e.status === 1 && e.home_display === 1
    ))
    .sort((a, b) => {
      const ae = a.speaker_editions?.find(e => e.conf_year === currentYear);
      const be = b.speaker_editions?.find(e => e.conf_year === currentYear);
      return (ae?.home_priority ?? ae?.priority ?? 0) - (be?.home_priority ?? be?.priority ?? 0);
    })
    .slice(0, 4)
    .map(s => ({
      name: s.name,
      institution: s.affiliation || '',
      country: s.country || '',
      photo: toSpeakerPhoto(s.photo),
      href: withBase(`/speaker/${toSlug(s.name)}`),
    }));

  // Program items — only for the current edition year. Hide the whole
  // section if none. Dedupe on (speaker_id, title) so the CMS quirk of
  // carrying two rows for the same talk (Poster Virtual + Keynote In-
  // Person, etc.) doesn't fill both top-2 slots with the same talk.
  const seenProgramItems = new Set<string>();
  const programItems = (speakersData?.speakers ?? [])
    .filter(s => s.is_program)
    .flatMap(s =>
      (s.program_editions ?? [])
        .filter(pe => pe.conf_year === currentYear && pe.status === 1)
        .map(pe => ({ speaker: s, program: pe }))
    )
    .sort((a, b) => (a.program.priority ?? 0) - (b.program.priority ?? 0))
    .filter(({ speaker: s, program: pe }) => {
      const key = `${s.speaker_id}|${(pe.title || '').trim().toLowerCase()}`;
      if (seenProgramItems.has(key)) return false;
      seenProgramItems.add(key);
      return true;
    })
    .slice(0, 2)
    .map(({ speaker: s, program: pe }) => {
      const titleSlug = pe.title ? toSlug(pe.title) : '';
      const titleHref = titleSlug && currentYear
        ? withBase(`/program/scientific-program/${currentYear}/${titleSlug}`)
        : '';
      return {
        type: pe.presentation || 'Presentation',
        title: pe.title || '',
        name: s.name,
        designation: `${s.affiliation || ''}, ${s.country || ''}`.replace(/^, |, $/g, ''),
        profileHref: withBase(`/speaker/${toSlug(s.name)}`),
        titleHref,
      };
    });

  return (
    <>
      <PageBanner
        title={currentSession?.title || 'Materials Science Education'}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Sessions', href: '/program/scientific-sessions' },
          { label: currentSession?.title || 'Materials Science Education' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">
              <div className="session-individual">
                <div className="row">
                  <div className="col-md-12">
                    <div className="">
                      <div className="s-titel">{currentSession?.title || 'Materials Science Education'}</div>
                      {currentSession?.description ? (
                        <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: currentSession.description }} />
                      ) : (
                        <p>
                          <a href="#">Materials science education</a> refers to the study and practice of materials science as a profession. It encompasses population-level prevention, health promotion, epidemiology, and policy — combined with the disciplines that drive measurable improvements in community wellbeing.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Related Sessions */}
                <div className="row">
                  <div className="col-md-12 related-sessions">
                    <h2 className="heading"> Related Sessions  </h2>
                    <ul>
                      {sessionsList.map((session, index) => (
                        <li key={index}>
                          {' '}<a href={session.href} title={session.title}>
                            <span>{index + 1}. </span>{session.title}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Scientific Program — only when current edition year has program data */}
                {programItems.length > 0 && (
                  <div className="row">
                    <div className="col-md-12 related-sessions">
                      <h2 className="heading"> Scientific Program  </h2>
                      <div className="s-programs">
                        <div className="row">
                          <div className="col-md-12">
                            <div className="comments">
                              {programItems.map((item, index) => (
                                <div key={index} className="comment border-bottom">
                                  <div className="text">
                                    <span className="m-b-10 point">{item.type}</span>
                                    <div className="text_holder">
                                      <h3>
                                        {item.titleHref ? (
                                          <>
                                            {' '}<a href={item.titleHref} title={item.title} className="title-link">
                                              Title : {item.title}
                                            </a>
                                          </>
                                        ) : (
                                          <span className="title-link">Title : {item.title}</span>
                                        )}
                                      </h3>
                                    </div>
                                    <h4 className="name">
                                      {item.name}, <span className="designation">  {item.designation} </span>
                                    </h4>
                                    <div className="btn-group">
                                      <a className="btn btn-light s-links" target="_blank" rel="noopener noreferrer" title={`${editionShortName} - ${item.name}`} href={item.profileHref}>	View Profile </a>
                                      {item.titleHref && (
                                        <a className="btn btn-light s-links" target="_blank" rel="noopener noreferrer" title={item.title} href={item.titleHref}> HTML </a>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="row m-t-20">
                          <div className="text-center">
                            <a href={withBase(`/program/scientific-program/${currentYear ?? ''}`)} title="Scientific Program" className="btn-1 btn-rounded btn-reveal">
                              <span> View Full Scientific Program </span>
                              <i className="fa fa-arrow-right"></i>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Committee Members */}
                {committeeList.length > 0 && (
                  <div className="row">
                    <div className="col-md-12 box-shadow">
                      <h2 className="committee-heading"> Committee Members  </h2>
                      <div className="session-committee">
                        <div className="row team-members team-members-shadow m-b-10">
                          <div className="col-md-12">
                            {committeeList.map((member, index) => (
                              <div key={index} className="col-xs-6 col-md-4 m-size">
                                <div className="team-member committee-members">
                                  <div className="team-image ">
                                    <img src={member.photo} title={member.name} alt={`Speaker at ${editionShortName} - ${member.name}`} />
                                  </div>
                                  <div className="team-desc">
                                    <h3><a href={member.href} title={member.name}>{member.name}</a></h3>
                                    <span>{member.role}, {member.country}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="row">
                          <div className="text-center m-l-20">
                            <a href={withBase(`/scientific-committee/${currentYear ?? ''}`)} title="View All Members" className="btn-1 btn-rounded btn-reveal">
                              <span> View All Members </span>
                              <i className="fa fa-arrow-right"></i>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Session Speakers */}
                {speakersList.length > 0 && (
                  <div className="row">
                    <div className="col-md-12 box-shadow">
                      <h2 className="committee-heading"> {editionShortName.toUpperCase()} Speakers  </h2>
                      <div className="session-speakers">
                        <div className="row team-members team-members-shadow m-b-10">
                          {speakersList.map((speaker, index) => (
                            <div key={index} className="col-md-3 col-sm-4 col-xs-6">
                              <div className="team-member h-speakers">
                                <div className="team-image">
                                  <img src={speaker.photo} title={speaker.name} alt={`Speaker at ${editionShortName} - ${speaker.name}`} />
                                </div>
                                <div className="team-desc">
                                  <h3><a href={speaker.href} title={speaker.name}>{speaker.name} </a></h3>
                                  <span>{[speaker.institution, speaker.country].filter(Boolean).join(', ')}</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="row m-t-20">
                          <div className="text-center">
                            <a href={withBase(`/speakers/${currentYear ?? ''}`)} title={`${editionShortName} Speakers`} className="btn-1 btn-rounded btn-reveal">
                              <span> View All Speakers </span>
                              <i className="fa fa-arrow-right"></i>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tags — each links to the current session URL (SEO anchor variants) */}
                {tagsList.length > 0 && currentSession?.page_url && (
                  <div className="row">
                    <div className="col-md-12 tags-sessions">
                      <h2 className="heading"> Tags  </h2>
                      <ul>
                        {tagsList.map((tag, index) => (
                          <li key={index}>
                            {' '}<a
                              href={withBase(`/program/scientific-sessions/${currentSession.page_url}`)}
                              title={tag}
                            >{tag} </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Submit Today CTA */}
                <div className="row">
                  <div className="col-md-12">
                    <div className="submit-today text-center">
                      <h2> Submit your abstract Today </h2>
                      <div className="click-btn">
                        {' '}<a href={withBase("/submit-abstract")} title="Submit Abstract">Click Here</a>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </section>
      <PageJsonLd
        pathname={targetSlug ? `/program/scientific-sessions/${targetSlug}` : '/program/scientific-sessions'}
        title={currentSession?.title || 'Scientific Sessions'}
        breadcrumbTitle={currentSession?.title || 'Scientific Sessions'}
        parentBreadcrumb={targetSlug ? { name: 'Scientific Sessions', pathname: '/program/scientific-sessions' } : undefined}
      />
    </>
  );
}
