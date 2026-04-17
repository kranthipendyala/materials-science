"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toS3Url } from "@/lib/cms";
import PastConferenceAccordions from "@/components/PastConferenceAccordions";

interface PastEventPerson {
  id: number;
  speaker_id: number;
  name: string;
  affiliation: string;
  country: string;
  page_url: string;
  priority: number;
  status: number;
}

interface PastEventProps {
  id: string;
  conference_short_name: string;
  conf_year: string;
  city_name: string;
  country_name: string;
  overview_heading: string;
  overview: string;
  short_descr: string;
  past_descr: string;
  hashtags: { hashtag: string; rdlink: string; url_action: number }[];
  book_pdf: string;
  program_pdf: string;
  gallery_link: string;
  gallery: { id: number }[];
  committee: PastEventPerson[];
  speakers: PastEventPerson[];
  program: PastEventPerson[];
}

export default function PastConferences({ pastEvents }: { pastEvents: PastEventProps[] }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!pastEvents || pastEvents.length === 0) return null;
  if (!mounted) return <section className="p-t-20 p-b-20 background-grey" />;

  return (
    <section className="p-t-20 p-b-20 background-grey">
      <div className="container">
        <div className="row">
          <div className="col-md-12 col-xs-12">
            <div className="heading whiteBg_heading m-b-20">
              <h2>Past Conference Information</h2>
            </div>
            <div className="tabs linetriangle pciTabs" suppressHydrationWarning>
              <ul className="tabs-navigation">
                {pastEvents.map((pe, i) => (
                  <li key={pe.id} className={i === 0 ? "active" : ""}>
                    <a href={`#conf_${pe.id}`}>{pe.conference_short_name}</a>
                  </li>
                ))}
              </ul>
              <div className="tabs-content scrollTab" suppressHydrationWarning>
                {pastEvents.map((pe, i) => {
                  const committee = (pe.committee?.filter(p => p.status === 1) ?? [])
                    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
                  const speakers = (pe.speakers?.filter(p => p.status === 1) ?? [])
                    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
                  const program = (pe.program?.filter(p => p.status === 1) ?? [])
                    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));

                  return (
                    <div key={pe.id} className={`tab-pane${i === 0 ? " active" : ""}`} id={`conf_${pe.id}`} suppressHydrationWarning>
                      {pe.overview_heading && (
                        <h3 className="text-b-color m-b-5">{pe.overview_heading}</h3>
                      )}
                      {pe.overview && (
                        <p style={{ fontStyle: 'italic', marginBottom: 10 }}>{pe.overview}</p>
                      )}
                      {(pe.city_name || pe.country_name) && (
                        <p className="m-b-10"><strong>{[pe.city_name, pe.country_name].filter(Boolean).join(', ')}</strong></p>
                      )}

                      {pe.past_descr ? (
                        <div
                          style={{ textAlign: 'justify' }}
                          suppressHydrationWarning
                          dangerouslySetInnerHTML={{ __html: pe.past_descr }}
                        />
                      ) : pe.short_descr ? (
                        <div
                          style={{ textAlign: 'justify' }}
                          suppressHydrationWarning
                          dangerouslySetInnerHTML={{ __html: pe.short_descr }}
                        />
                      ) : null}

                      {pe.hashtags?.length > 0 && (
                        <div className="pci-hashtags">
                          {pe.hashtags.map((tag, j) =>
                            tag.url_action === 1 ? (
                              <a key={j} href={tag.rdlink} target="_blank" rel="noopener noreferrer" className="pci-hashtag">{tag.hashtag}</a>
                            ) : (
                              <span key={j} className="pci-hashtag">{tag.hashtag}</span>
                            )
                          )}
                        </div>
                      )}

                      {(committee.length > 0 || speakers.length > 0 || program.length > 0) && (
                        <PastConferenceAccordions
                          committee={committee}
                          speakers={speakers}
                          program={program}
                        />
                      )}

                      <div className="pci-actions m-t-20">
                        {pe.book_pdf && (
                          <a href={toS3Url(pe.book_pdf)} target="_blank" rel="noopener noreferrer" className="btn btn-outline-theme">Abstract Book</a>
                        )}
                        {pe.program_pdf && (
                          <a href={toS3Url(pe.program_pdf)} target="_blank" rel="noopener noreferrer" className="btn btn-outline-theme">Program PDF</a>
                        )}
                        {(pe.gallery_link || (pe.gallery && pe.gallery.length > 0)) && (
                          <a href={pe.gallery_link || `/gallery/${pe.conf_year}`} className="btn btn-outline-theme" target={pe.gallery_link ? '_blank' : undefined} rel={pe.gallery_link ? 'noopener noreferrer' : undefined}>Full Gallery</a>
                        )}
                        <Link href={`/speakers/${pe.conf_year}`} className="btn btn-outline-theme">Speakers</Link>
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
  );
}
