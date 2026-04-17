import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import Link from 'next/link';
import { getScientificSessions, getCmsSpeakers, toSpeakerPhoto, toSlug } from '@/lib/cms';
import { sessions as dummySessions, speakers as dummySpeakers, committeeMembers as dummyCommittee, PLACEHOLDER } from '@/lib/dummy-data';

const subTopics = [
  'Nursing Ethics',
  'Nursing Management',
  'Nursing Leadership',
  'Innovations in Nursing Education',
  'Evidence-Based Teaching and Learning',
  'Health Education',
];

const tags = [
  'Nursing Education Conferences',
  'Nursing Education Conferences',
  'Nursing Education Conferences',
  'Nursing Education Conferences',
  'Nursing Education Conferences',
  'Nursing Education Conferences',
  'Nursing Education Conferences',
  'Nursing Education Conferences',
];

const fallbackProgramItems = [
  {
    type: 'Keynote Presentation (In-Person)',
    title: 'Nursing competence: Building the nursing interactive field in BSN students',
    name: 'Patricia M Burrell',
    designation: 'Hawaii Pacific University, United States',
    profileHref: '#',
    abstractHref: '#',
  },
  {
    type: 'Keynote Presentation (In-Person)',
    title: 'Nursing competence: Building the nursing interactive field in BSN students',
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
  const [p, sp, sessionsData, speakersData] = await Promise.all([
    params ? params : Promise.resolve({} as { slug?: string }),
    searchParams ? searchParams : Promise.resolve({} as { slug?: string }),
    getScientificSessions(),
    getCmsSpeakers(),
  ]);
  const targetSlug = p.slug || sp.slug;

  // Sessions list (sidebar)
  const cmsSessions = sessionsData?.sessions?.filter(s => s.status === 1) ?? [];
  const sessionsList = cmsSessions.length > 0
    ? cmsSessions.map(s => ({ title: s.title, href: s.page_url ? `/program/scientific-sessions/${s.page_url}` : '#' }))
    : dummySessions.map(s => ({ title: s.title, href: '#' }));

  // Current session (matched by slug, or first)
  const currentSession = targetSlug
    ? cmsSessions.find(s => s.page_url === targetSlug) ?? cmsSessions[0]
    : cmsSessions[0];

  // Committee members from CMS
  const cmsCommittee = speakersData?.speakers?.filter(s => s.is_committee) ?? [];
  const committeeList = cmsCommittee.length > 0
    ? cmsCommittee.slice(0, 3).map(m => ({
        name: m.name,
        role: m.affiliation || '',
        country: m.country || '',
        photo: toSpeakerPhoto(m.photo),
        href: `/speaker/${toSlug(m.name)}`,
      }))
    : dummyCommittee.slice(0, 3).map(m => ({
        name: m.name,
        role: m.role,
        country: m.country,
        photo: PLACEHOLDER.speaker,
        href: '#',
      }));

  // Speakers from CMS
  const cmsSpeakers = speakersData?.speakers?.filter(s => s.is_speaker) ?? [];
  const speakersList = cmsSpeakers.length > 0
    ? cmsSpeakers.slice(0, 4).map(s => ({
        name: s.name,
        institution: s.affiliation || '',
        photo: toSpeakerPhoto(s.photo),
        href: `/speaker/${toSlug(s.name)}`,
      }))
    : dummySpeakers.slice(0, 4).map(s => ({
        name: s.name,
        institution: s.institution,
        photo: PLACEHOLDER.speaker,
        href: '#',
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
        title={currentSession?.title || 'Nursing Education'}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Sessions', href: '/program/scientific-sessions' },
          { label: currentSession?.title || 'Nursing Education' },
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
                      <div className="s-titel">{currentSession?.title || 'Nursing Education'}</div>
                      {currentSession?.description ? (
                        <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: currentSession.description }} />
                      ) : (
                        <p>
                          <a href="#">Nursing education</a> refers to the study and practice of nursing as a profession. This encompasses functions and responsibilities in patient physical care, as well as a blend of disciplines that both accelerates and assists the patient&#39;s return to health.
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
                                    <a className="btn btn-light s-links" target="_blank" rel="noopener noreferrer" title={`Singapore Nursing Research Conference2026 - ${item.name}`} href={item.profileHref}>	View Profile </a>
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
                                  <img src={member.photo} title={member.name} alt={`Speaker at Singapore Nursing Research Conference 2026 - ${member.name}`} />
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
                          <a href="#" target="_blank" rel="noopener noreferrer" title="" className="btn-1 btn-rounded btn-reveal">
                            <span> View All Members </span>
                            <i className="fa fa-arrow-right"></i>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Session Speakers */}
                <div className="row">
                  <div className="col-md-12 box-shadow">
                    <div className="committee-heading"> NURSING 2026 Speakers  </div>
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
                          <a href="#" target="_blank" title="NURSING 2026 Speakers" className="btn-1 btn-rounded btn-reveal">
                            <span> View All Speakers </span>
                            <i className="fa fa-arrow-right"></i>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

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
                        {' '}<a href="#" title="Submit Abstract" className="">Click Here</a>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
