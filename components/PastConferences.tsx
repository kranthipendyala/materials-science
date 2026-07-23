"use client";

import { useState } from "react";
import Link from "next/link";
import { toS3Url, toSlug } from "@/lib/cms";
import { withBase } from "@/lib/basePath";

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

function AccordionSection({
  title,
  count,
  people,
  isOpen,
  onToggle,
}: {
  title: string;
  count: number;
  people: readonly { name: string; affiliation: string; country?: string; page_url?: string }[];
  isOpen: boolean;
  onToggle: () => void;
}) {
  if (count === 0) return null;
  return (
    <div className="pc-accordion">
      <button type="button" className="pc-accordion-header" onClick={onToggle} aria-expanded={isOpen}>
        <span>{title} ({count})</span>
        <svg
          className={`pc-chevron ${isOpen ? "pc-chevron-open" : ""}`}
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <polyline points="6,9 12,15 18,9"></polyline>
        </svg>
      </button>
      {isOpen && (
        <div className="pc-accordion-content">
          <div className="pc-person-grid">
            {people.map((person, i) => {
              const href = person.page_url
                ? `/speaker/${person.page_url}`
                : person.name
                ? `/speaker/${toSlug(person.name)}`
                : "#";
              const inst = (person.affiliation || "").trim();
              const ctry = (person.country || "").trim();
              const same = inst && ctry && inst.toLowerCase() === ctry.toLowerCase();
              return (
                <div key={i} className="pc-person">
                  <Link href={href} className="pc-person-link">{person.name}</Link>
                  <p className="pc-person-affiliation">{[inst, same ? "" : ctry].filter(Boolean).join(", ")}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function joinLocation(city?: string, country?: string): string {
  const c = (city || "").trim();
  const cy = (country || "").trim();
  const same = c && cy && c.toLowerCase() === cy.toLowerCase();
  return [c, same ? "" : cy].filter(Boolean).join(", ");
}

export default function PastConferences({ pastEvents }: { pastEvents?: PastEventProps[] }) {
  const hasData = pastEvents && pastEvents.length > 0;
  const tabs = hasData
    ? pastEvents.map((pe) => {
        const loc = joinLocation(pe.city_name, pe.country_name);
        return {
          key: pe.conf_year,
          label: [pe.conf_year, loc].filter(Boolean).join(" - "),
        };
      })
    : [];

  const [activeKey, setActiveKey] = useState<string>(tabs[0]?.key || "");
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);

  if (!hasData) return null;

  const active = pastEvents.find((pe) => pe.conf_year === activeKey) || pastEvents[0];
  const committee = (active.committee?.filter((p) => p.status === 1) ?? [])
    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
  const speakers = (active.speakers?.filter((p) => p.status === 1) ?? [])
    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
  const program = (active.program?.filter((p) => p.status === 1) ?? [])
    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
  const locationParts = joinLocation(active.city_name, active.country_name);

  const handleAccordionToggle = (section: string) =>
    setOpenAccordion(openAccordion === section ? null : section);

  return (
    <section className="p-t-20 p-b-20 background-grey">
      <div className="container">
        <div className="pc-container">
          <div className="pc-header heading whiteBg_heading m-b-20">
            <h2>Past Conference Information</h2>
          </div>

          <div className="pc-tab-nav">
            <div className="pc-tab-list">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`pc-tab-button ${activeKey === tab.key ? "active" : ""}`}
                  onClick={() => { setActiveKey(tab.key); setOpenAccordion(null); }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pc-tab-content">
            {(active.overview_heading || active.overview || locationParts) && (
              <div className="pc-overview">
                {active.overview_heading && (
                  <h3 className="pc-overview-heading text-b-color">{active.overview_heading}</h3>
                )}
                {active.overview && (
                  <p className="pc-overview-theme">{active.overview}</p>
                )}
                {locationParts && (
                  <p className="pc-overview-location"><strong>{locationParts}</strong></p>
                )}
              </div>
            )}

            {active.short_descr && (
              <div
                className="pc-description"
                suppressHydrationWarning
                dangerouslySetInnerHTML={{ __html: active.short_descr }}
              />
            )}

            {active.hashtags?.length > 0 && (
              <div className="pc-hashtags">
                {active.hashtags.map((tag, i) =>
                  tag.url_action === 1 ? (
                    <a key={i} href={tag.rdlink} className="pc-hashtag" target="_blank" rel="noopener noreferrer">{tag.hashtag}</a>
                  ) : (
                    <span key={i} className="pc-hashtag">{tag.hashtag}</span>
                  )
                )}
              </div>
            )}

            {(committee.length > 0 || speakers.length > 0 || program.length > 0) && (
              <div className="pc-accordions">
                <AccordionSection
                  title="Organizing Committee"
                  count={committee.length}
                  people={committee}
                  isOpen={openAccordion === "committee"}
                  onToggle={() => handleAccordionToggle("committee")}
                />
                <AccordionSection
                  title="Speakers"
                  count={speakers.length}
                  people={speakers}
                  isOpen={openAccordion === "speakers"}
                  onToggle={() => handleAccordionToggle("speakers")}
                />
                <AccordionSection
                  title="Poster Presenters"
                  count={program.length}
                  people={program}
                  isOpen={openAccordion === "program"}
                  onToggle={() => handleAccordionToggle("program")}
                />
              </div>
            )}

            <div className="pc-action-links">
              {active.book_pdf && (
                <a href={toS3Url(active.book_pdf)} className="btn btn-outline-theme pc-action-btn" target="_blank" rel="noopener noreferrer">Abstract Book</a>
              )}
              {active.program_pdf && (
                <a href={toS3Url(active.program_pdf)} className="btn btn-outline-theme pc-action-btn" target="_blank" rel="noopener noreferrer">Program PDF</a>
              )}
              {/* Raw <a>, so Next does not add the basePath the way it does for
                  the <Link> below. gallery_link is an absolute external URL. */}
              {(active.gallery_link || (active.gallery && active.gallery.length > 0)) && (
                <a
                  href={active.gallery_link || withBase(`/gallery/${active.conf_year}`)}
                  className="btn btn-outline-theme pc-action-btn"
                  target={active.gallery_link ? "_blank" : undefined}
                  rel={active.gallery_link ? "noopener noreferrer" : undefined}
                >
                  Full Gallery
                </a>
              )}
              <Link href={`/speakers/${active.conf_year}`} className="btn btn-outline-theme pc-action-btn">Speakers</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
