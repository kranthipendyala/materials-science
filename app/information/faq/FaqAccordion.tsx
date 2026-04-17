"use client";

import { useState } from "react";
import type { FaqItem } from "@/lib/cms";

export default function FaqAccordion({ faqs }: { faqs: FaqItem[] }) {
  const [openIds, setOpenIds] = useState<Set<number>>(() => new Set(faqs.map((f) => f.faq_id)));

  if (faqs.length === 0) return <p>FAQ coming soon.</p>;

  function toggle(id: number) {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
      {faqs.map((item) => {
        const isOpen = openIds.has(item.faq_id);
        return (
          <div key={item.faq_id}>
            <button
              type="button"
              className={`accordion${isOpen ? " active" : ""}`}
              onClick={() => toggle(item.faq_id)}
              style={{ width: "100%", textAlign: "left", border: "none", cursor: "pointer" }}
            >
              {item.title}
            </button>
            {isOpen && (
              <div
                className="panel"
                style={{ display: "block" }}
                suppressHydrationWarning
                dangerouslySetInnerHTML={{ __html: item.description }}
              />
            )}
          </div>
        );
      })}
    </>
  );
}
