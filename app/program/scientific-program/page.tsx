import type { Metadata } from 'next';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getCmsSpeakers, getCurrentEditionYear, toSpeakerPhoto, toSlug } from '@/lib/cms';
import { PLACEHOLDER } from '@/lib/dummy-data';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'scientific-program',
    canonical: '/program/scientific-program',
    fallbackTitle: 'Scientific Program',
    fallbackDescription: 'View the full scientific program with keynote presentations and speaker abstracts.',
  });
}

const days = [
  { id: 'event_0', label: 'Day-01', date: 'March 19, 2026', active: true },
  { id: 'event_1', label: 'Day-02', date: 'March 20, 2026', active: false },
  { id: 'event_2', label: 'Day-03', date: 'March 21, 2026', active: false },
];

const fallbackEntries = [
  {
    day: 0,
    image: PLACEHOLDER.speaker,
    type: 'Keynote Presentation (In-Person)',
    title: 'Nursing competence: Building the nursing interactive field in BSN students',
    name: 'Patricia M Burrell',
    designation: 'Hawaii Pacific University, United States',
    abstract: "Nursing competence is highly dependent upon the nurse's ability to communicate both verbally and non-verbally with their patients. The nurse's ability to pick up on the overall sense of the patient's well-being or lack thereof is what comprises the Nursing Inter [....]",
    profileHref: '/speakers-profile',
    abstractHref: '/speakers-title',
  },
  {
    day: 1,
    image: PLACEHOLDER.speaker,
    type: 'Keynote Presentation (In-Person)',
    title: 'Nursing competence: Building the nursing interactive field in BSN students',
    name: 'Patricia M Burrell',
    designation: 'Hawaii Pacific University, United States',
    abstract: "Nursing competence is highly dependent upon the nurse's ability to communicate both verbally and non-verbally with their patients. The nurse's ability to pick up on the overall sense of the patient's well-being or lack thereof is what comprises the Nursing Inter [....]",
    profileHref: '/speakers-profile',
    abstractHref: '/speakers-title',
  },
  {
    day: 2,
    image: PLACEHOLDER.speaker,
    type: 'Keynote Presentation (In-Person)',
    title: 'Nursing competence: Building the nursing interactive field in BSN students',
    name: 'Patricia M Burrell',
    designation: 'Hawaii Pacific University, United States',
    abstract: "Nursing competence is highly dependent upon the nurse's ability to communicate both verbally and non-verbally with their patients. The nurse's ability to pick up on the overall sense of the patient's well-being or lack thereof is what comprises the Nursing Inter [....]",
    profileHref: '/speakers-profile',
    abstractHref: '/speakers-title',
  },
];

export default async function ScientificProgramPage() {
  const [speakersData, currentYear] = await Promise.all([
    getCmsSpeakers(),
    getCurrentEditionYear(),
  ]);

  // Build program entries from CMS speakers who have program_editions for the current year
  const cmsEntries: typeof fallbackEntries = [];
  if (speakersData?.speakers) {
    for (const s of speakersData.speakers) {
      const programEditions = s.program_editions?.filter(
        (pe) => pe.conf_year === currentYear
      ) ?? [];
      for (const pe of programEditions) {
        cmsEntries.push({
          day: (pe.event_day || 1) - 1, // event_day is 1-based, tabs are 0-based
          image: toSpeakerPhoto(s.photo),
          type: pe.presentation || 'Presentation',
          title: pe.title || '',
          name: s.name,
          designation: `${s.affiliation || ''}, ${s.country || ''}`.replace(/^, |, $/g, ''),
          abstract: pe.abstract || '',
          profileHref: `/speaker/${toSlug(s.name)}`,
          abstractHref: `/speaker/${toSlug(s.name)}`,
        });
      }
    }
  }

  const programEntries = cmsEntries.length > 0 ? cmsEntries : fallbackEntries;

  return (
    <>
      <PageBanner
        title="NURSING 2026"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Scientific Program', href: '#' },
          { label: 'NURSING 2026' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9 border-left">

              <div className="tabs linetriangle justified cst">
                <ul className="tabs-navigation">
                  {days.map((day, index) => (
                    <li key={index} className={day.active ? 'active' : ''}>
                      <a href={`#${day.id}`}>
                        {day.label}<br />
                        <span>{day.date}</span>
                      </a>
                    </li>
                  ))}
                </ul>
                <div className="tabs-content p-0 ">
                  {days.map((day, dayIndex) => {
                    const entries = programEntries.filter(e => e.day === dayIndex);
                    return (
                      <div key={day.id} className={`tab-pane ${day.active ? 'active' : ''}`} id={day.id}>
                        <div className="comments">
                          {entries.map((entry, entryIndex) => (
                            <div key={entryIndex} className="comment border-bottom">
                              <div className="image">
                                <img alt="" title="" src={entry.image} className="avatar" />
                              </div>
                              <div className="text">
                                <div className="point">{entry.type}</div>
                                <div className="text_holder">
                                  <h5>Title : <a href={entry.abstractHref} title="" className="title-link">{entry.title}</a></h5>
                                </div>
                                <h5 className="name">
                                  <a href={entry.profileHref} title={entry.name}>{entry.name}</a>, <span className="designation"> {entry.designation} </span>
                                </h5>
                                <p>
                                  {entry.abstract}
                                  {' '}&raquo; <a className="red-link" title="" href={entry.abstractHref}>Read More</a>
                                </p>
                                <div className="btn-group">
                                  <a className="btn btn-light s-links" title={entry.name} href={entry.profileHref}>	View Profile </a>
                                  <a className="btn btn-light s-links" title="" href={entry.abstractHref}> View Abstract </a>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>
    </>
  );
}
