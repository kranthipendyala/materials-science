"use client";

import { useState } from "react";
import Link from "next/link";
import { toSlug } from "@/lib/cms";

interface Person {
  speaker_id?: number;
  name: string;
  affiliation: string;
  country?: string;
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
  people: readonly Person[];
  isOpen: boolean;
  onToggle: () => void;
}) {
  if (count === 0) return null;
  return (
    <div className="pci-accordion">
      <button type="button" onClick={onToggle} className="pci-accordion-header" aria-expanded={isOpen}>
        <span>{title} ({count})</span>
        <i className={`fa fa-angle-${isOpen ? 'up' : 'down'}`} aria-hidden="true"></i>
      </button>
      {isOpen && (
        <div className="pci-accordion-body">
          <div className="row">
            {people.map((person, i) => {
              const href = person.name ? `/speaker/${toSlug(person.name)}` : '#';
              return (
                <div key={i} className="col-md-4 col-sm-6 col-xs-12 pci-person">
                  <Link href={href} className="pci-person-name">{person.name}</Link>
                  <div className="pci-person-info">
                    {[person.affiliation, person.country].filter(Boolean).join(', ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PastConferenceAccordions({
  committee,
  speakers,
  program,
}: {
  committee: Person[];
  speakers: Person[];
  program: Person[];
}) {
  const [openSection, setOpenSection] = useState<string | null>(null);
  const toggle = (s: string) => setOpenSection(openSection === s ? null : s);

  return (
    <div className="pci-accordions m-t-20">
      <AccordionSection
        title="Organizing Committee"
        count={committee.length}
        people={committee}
        isOpen={openSection === "committee"}
        onToggle={() => toggle("committee")}
      />
      <AccordionSection
        title="Speakers"
        count={speakers.length}
        people={speakers}
        isOpen={openSection === "speakers"}
        onToggle={() => toggle("speakers")}
      />
      <AccordionSection
        title="Poster Presenters"
        count={program.length}
        people={program}
        isOpen={openSection === "program"}
        onToggle={() => toggle("program")}
      />
    </div>
  );
}
