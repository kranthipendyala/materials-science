"use client";

import { useState } from "react";

interface ProgramTabsProps {
  tabs: {
    dayNum: number;
    dateLabel: string;
    content: React.ReactNode;
  }[];
}

export default function ProgramTabs({ tabs }: ProgramTabsProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  return (
    <div className="tabs linetriangle justified cst">
      <ul className="tabs-navigation">
        {tabs.map((tab, idx) => (
          <li key={tab.dayNum} className={idx === activeIdx ? "active" : ""}>
            <a
              href={`#event_${tab.dayNum}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveIdx(idx);
              }}
            >
              Day-{String(tab.dayNum).padStart(2, "0")}
              {tab.dateLabel && (
                <>
                  <br />
                  <span>{tab.dateLabel}</span>
                </>
              )}
            </a>
          </li>
        ))}
      </ul>
      <div className="tabs-content p-0">
        {tabs.map((tab, idx) => (
          <div
            key={tab.dayNum}
            className={`tab-pane ${idx === activeIdx ? "active" : ""}`}
            id={`event_${tab.dayNum}`}
          >
            {tab.content}
          </div>
        ))}
      </div>
    </div>
  );
}
