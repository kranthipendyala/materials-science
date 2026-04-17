// ============================================================
// ABOUT ORGANIZER CONTENT
// Edit this file to customize the organizer information.
// ============================================================

import { site } from "../site";

export const aboutOrganizerContent = {
  /** Organizer description paragraphs */
  description: [
    `${site.organizer.name} is dedicated to meeting the needs and pursuing the collective goals of the scientific community, specifically focusing on advancing knowledge exchange in science, engineering, and technology. We facilitate collaboration between scientists, academicians, and researchers across disciplines and interdisciplinary fields.`,
    `${site.organizer.name} is proficient in organizing conferences, meetings, seminars, and workshops with distinguished speakers from around the world, providing a broad range of networking opportunities to globalize your research and create your own identity.`,
    `Participation from numerous countries and universities have contributed to the success of our conferences. Our conferences typically run for 2-3 days, featuring keynote and plenary sessions along with workshops and poster presentations.`,
    `In a short time, ${site.organizer.name} has succeeded in building a unique platform for professionals, budding researchers, and experts from different countries, universities, research institutions, industries, and companies, creating opportunities for networking and knowledge sharing.`,
  ],

  /** Upcoming events placeholder */
  upcomingEvents: [
    { month: "Mon", day: "DD", dateRange: "Month DD-DD, YYYY", title: "International Conference on Topic A" },
    { month: "Mon", day: "DD", dateRange: "Month DD-DD, YYYY", title: "International Conference on Topic B" },
    { month: "Mon", day: "DD", dateRange: "Month DD-DD, YYYY", title: "International Conference on Topic C" },
    { month: "Mon", day: "DD", dateRange: "Month DD-DD, YYYY", title: "International Conference on Topic D" },
    { month: "Mon", day: "DD", dateRange: "Month DD-DD, YYYY", title: "International Conference on Topic E" },
    { month: "Mon", day: "DD", dateRange: "Month DD-DD, YYYY", title: "International Conference on Topic F" },
  ],
} as const;
