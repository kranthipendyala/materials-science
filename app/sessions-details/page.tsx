import type { Metadata } from 'next';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import PageJsonLd from '@/components/PageJsonLd';
import { getScientificSessions, getCmsSpeakers, getConferenceData, toSpeakerPhoto, toSlug } from '@/lib/cms';
import { sessions as dummySessions } from '@/lib/dummy-data';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata({ params, searchParams }: { params?: Promise<{ slug?: string }>; searchParams?: Promise<{ slug?: string }> }): Promise<Metadata> {
  const [p, sp, sessions, conf] = await Promise.all([
    params ? params : Promise.resolve({} as { slug?: string }),
    searchParams ? searchParams : Promise.resolve({} as { slug?: string }),
    getScientificSessions().catch(() => null),
    getConferenceData().catch(() => null),
  ]);
  const targetSlug = p.slug || sp.slug;
  const session = targetSlug
    ? sessions?.sessions?.find((s) => s.page_url === targetSlug)
    : sessions?.sessions?.find((s) => s.status === 1);
  const canonical = targetSlug ? `/program/scientific-sessions/${targetSlug}` : '/sessions-details';
  return buildMetadata({
    title: session?.meta_title || session?.title || 'Scientific Session Details',
    description: session?.meta_descr || session?.description?.replace(/<[^>]*>/g, '').slice(0, 160) || 'Detailed information about the scientific session.',
    keywords: session?.meta_keywords,
    canonical,
    schemaCode: conf?.schema_code,
  });
}

const subTopics = [
  'Public Health Ethics',
  'Public Health Management',
  'Public Health Leadership',
  'Innovations in Public Health Education',
  'Evidence-Based Teaching and Learning',
  'Health Education',
];

const tags = [
  'Public Health Education Conferences',
  'Public Health Education Conferences',
  'Public Health Education Conferences',
  'Public Health Education Conferences',
  'Public Health Education Conferences',
  'Public Health Education Conferences',
  'Public Health Education Conferences',
  'Public Health Education Conferences',
];

const fallbackProgramItems = [
  {
    type: 'Keynote Presentation (In-Person)',
    title: 'Public Health competence: Building the public health interactive field in BSN students',
    name: 'Patricia M Burrell',
    designation: 'Hawaii Pacific University, United States',
    profileHref: '#',
    abstractHref: '#',
  },
  {
    type: 'Keynote Presentation (In-Person)',
    title: 'Public Health competence: Building the public health interactive field in BSN students',
    name: 'Patricia M Burrell',
    designation: 'Hawaii Pacific University, United States',
    profileHref: '#',
    abstractHref: '#',
  },
];

interface Props {
  params?: Promise<{ slug?: string }>;
  searchParams?: Promise<{ slug?: string }>;
}

export default async function SessionsDetailsPage({ params, searchParams }: Props) {
  const [p, sp, sessionsData, speakersData, confData] = await Promise.all([
    params ? params : Promise.resolve({} as { slug?: string }),
    searchParams ? searchParams : Promise.resolve({} as { slug?: string }),
    getScientificSessions(),
    getCmsSpeakers(),
    getConferenceData(),
  ]);
  const targetSlug = p.slug || sp.slug;
  const latest = confData?.conferences?.find(c => c.is_latest);
  const currentYear = latest?.conf_year;
  const editionShortName = latest?.conference_short_name ?? '';

  // Sessions list (sidebar)
  const cmsSessions = sessionsData?.sessions?.filter(s => s.status === 1) ?? [];
  const sessionsList = cmsSessions.length > 0
    ? cmsSessions.map(s => ({ title: s.title, href: s.page_url ? `/program/scientific-sessions/${s.page_url}` : '#' }))
    : dummySessions.map(s => ({ title: s.title, href: '#' }));

  // Current session (matched by slug, or first)
  const currentSession = targetSlug
    ? cmsSessions.find(s => s.page_url === targetSlug) ?? cmsSessions[0]
    : cmsSessions[0];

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
      href: `/speaker/${toSlug(m.name)}`,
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
      photo: toSpeakerPhoto(s.photo),
      href: `/speaker/${toSlug(s.name)}`,
    }));

  // Program items from CMS speakers with program_editions
  const cmsProgramSpeakers = speakersData?.speakers?.filter(s => s.is_program && s.program_editions?.length > 0) ?? [];
  const programItems = cmsProgramSpeakers.length > 0
    ? cmsProgramSpeakers.slice(0, 2).map(s => {
        const pe = s.program_editions[0];
        return {
          type: pe.presentation || 'Presentation',
          title: pe.title || '',
          name: s.name,
          designation: `${s.affiliation || ''}, ${s.country || ''}`.replace(/^, |, $/g, ''),
          profileHref: `/speaker/${toSlug(s.name)}`,
          abstractHref: `/speaker/${toSlug(s.name)}`,
        };
      })
    : fallbackProgramItems;

  return (
    <>
      <PageBanner
        title={currentSession?.title || 'Public Health Education'}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Sessions', href: '/program/scientific-sessions' },
          { label: currentSession?.title || 'Public Health Education' },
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
                      <div className="s-titel">{currentSession?.title || 'Public Health Education'}</div>
                      {currentSession?.description ? (
                        <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: currentSession.description }} />
                      ) : (
                        <p>
                          <a href="#">Public Health education</a> refers to the study and practice of public health as a profession. This encompasses functions and responsibilities in patient physical care, as well as a blend of disciplines that both accelerates and assists the patient&#39;s return to health.
                        </p>
                      )}
                      <ul>
                        {subTopics.map((topic, index) => (
                          <li key={index}>{topic}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Related Sessions */}
                <div className="row">
                  <div className="col-md-12 related-sessions">
                    <div className="heading"> Related Sessions  </div>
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

                {/* Scientific Program */}
                <div className="row">
                  <div className="col-md-12 related-sessions">
                    <div className="heading"> Scientific Program  </div>
                    <div className="s-programs">
                      <div className="row">
                        <div className="col-md-12">
                          <div className="comments">
                            {programItems.map((item, index) => (
                              <div key={index} className="comment border-bottom">
                                <div className="text">
                                  <span className="m-b-10 point">{item.type}</span>
                                  <div className="text_holder">
                                    <h5>
                                      {' '}<a href={item.abstractHref} target="_blank" rel="noopener noreferrer" title="" className="title-link">
                                        Title : {item.title}
                                      </a>
                                    </h5>
                                  </div>
                                  <h5 className="name">
                                    {item.name}, <span className="designation">  {item.designation} </span>
                                  </h5>
                                  <div className="btn-group">
                                    <a className="btn btn-light s-links" target="_blank" rel="noopener noreferrer" title={`International Public Health Conference2026 - ${item.name}`} href={item.profileHref}>	View Profile </a>
                                    <a className="btn btn-light s-links" target="_blank" rel="noopener noreferrer" title={item.name} href={item.abstractHref}> HTML </a>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="row m-t-20">
                        <div className="text-center">
                          <a href="#" target="_blank" rel="noopener noreferrer" title="Scientific Program" className="btn-1 btn-rounded btn-reveal">
                            <span> View Full Scientific Program </span>
                            <i className="fa fa-arrow-right"></i>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Committee Members */}
                {committeeList.length > 0 && (
                  <div className="row">
                    <div className="col-md-12 box-shadow">
                      <div className="committee-heading"> Committee Members  </div>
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
                            <a href={`/scientific-committee/${currentYear ?? ''}`} title="View All Members" className="btn-1 btn-rounded btn-reveal">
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
                      <div className="committee-heading"> {editionShortName.toUpperCase()} Speakers  </div>
                      <div className="session-speakers">
                        <div className="row team-members team-members-shadow m-b-10">
                          {speakersList.map((speaker, index) => (
                            <div key={index} className="col-md-3 col-sm-4 col-xs-6">
                              <div className="team-member h-speakers">
                                <div className="team-image">
                                  <img src={speaker.photo} title=" " alt="" />
                                </div>
                                <div className="team-desc">
                                  <h3><a href={speaker.href} title={speaker.name}>{speaker.name} </a></h3>
                                  <span>{speaker.institution}</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="row m-t-20">
                          <div className="text-center">
                            <a href={`/speakers/${currentYear ?? ''}`} title={`${editionShortName} Speakers`} className="btn-1 btn-rounded btn-reveal">
                              <span> View All Speakers </span>
                              <i className="fa fa-arrow-right"></i>
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tags */}
                <div className="row">
                  <div className="col-md-12 tags-sessions">
                    <div className="heading"> Tags  </div>
                    <ul>
                      {tags.map((tag, index) => (
                        <li key={index}>
                          {' '}<a href="#" title={tag}>{tag} </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Submit Today CTA */}
                <div className="row">
                  <div className="col-md-12">
                    <div className="submit-today text-center">
                      <h2> Submit your abstract Today </h2>
                      <div className="click-btn">
                        {' '}<a href="/submit-abstract" title="Submit Abstract">Click Here</a>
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
