// ============================================================
// HOME PAGE CONTENT
// Edit this file to customize the home page for your event.
// ============================================================

import { site } from "../site";

export const homeContent = {
  /** Hero banner badge text */
  bannerBadge: `${site.edition} \u2022 Premium Academic Conference`,

  /** Hero banner subtitle paragraph */
  bannerSubtitle:
    "Join leading researchers, practitioners, and industry experts for three days of cutting-edge research presentations, workshops, and networking.",

  /** Hero CTA buttons */
  heroCTAs: [
    { label: "Tentative Program", href: "/uploads/pdfs/tentative-program.pdf", variant: "green" as const },
    {
      label: "Early Bird Registration",
      subLabel: "Closes on Month DD, YYYY",
      href: "#",
      variant: "orange" as const,
    },
    {
      label: "Abstract Submission",
      subLabel: "Closes on Month DD, YYYY",
      href: "#",
      variant: "blue" as const,
    },
  ],

  /** About section */
  about: {
    heading: `About ${site.acronym} ${site.dates.year} - ${site.eventFormat}`,
    paragraphs: [
      `Innovation and collaboration will define the <strong>"${site.edition} of <a href="/">International Conference on Your Discipline</a>" (${site.acronym} ${site.dates.year})</strong>, taking place on <strong>${site.dates.display}</strong> at <strong>${site.location.display}</strong> and <strong>Online</strong> in a hybrid format. Centered on the theme <strong><em>"${site.theme}"</em></strong>, this conference seeks to bring together distinguished experts and professionals dedicated to advancing the field.`,
      `This premier conference will gather researchers, practitioners, industry leaders, and policymakers, providing a unique opportunity to explore the latest scientific discoveries and best practices in the field.`,
      `The conference covers a broad range of subjects, including foundational research, applied methodologies, emerging technologies, interdisciplinary approaches, and innovative applications.`,
      `Keynote addresses, scientific presentations, workshops, and case studies will facilitate vibrant discussions and knowledge exchange. ${site.acronym} ${site.dates.year} offers an exceptional platform to inspire collaboration, professional development, and breakthroughs.`,
    ],
  },

  /** Scientific sessions on home page */
  scientificSessions: [
    { title: "Emerging Technologies", href: "#" },
    { title: "Applied Research Methods", href: "#" },
    { title: "Data Analytics and AI", href: "#" },
    { title: "Sustainability and Innovation", href: "#" },
    { title: "Interdisciplinary Approaches", href: "#" },
  ],

  /** Scientific committee members on home page */
  committeeMembers: [
    { name: "Dr. Alex Morgan", slug: "dr-alex-morgan", image: "/images/placeholder-speaker.jpg", affiliation: "University of Research, United States" },
    { name: "Prof. Jamie Lee", slug: "prof-jamie-lee", image: "/images/placeholder-speaker.jpg", affiliation: "Institute of Technology, United Kingdom" },
    { name: "Dr. Sam Rivera", slug: "dr-sam-rivera", image: "/images/placeholder-speaker.jpg", affiliation: "National University, Germany" },
    { name: "Prof. Taylor Chen", slug: "prof-taylor-chen", image: "/images/placeholder-speaker.jpg", affiliation: "Academy of Sciences, China" },
    { name: "Dr. Jordan Blake", slug: "dr-jordan-blake", image: "/images/placeholder-speaker.jpg", affiliation: "Research Institute, France" },
    { name: "Prof. Casey Kim", slug: "prof-casey-kim", image: "/images/placeholder-speaker.jpg", affiliation: "Seoul National University, South Korea" },
    { name: "Dr. Robin Patel", slug: "dr-robin-patel", image: "/images/placeholder-speaker.jpg", affiliation: "University of Melbourne, Australia" },
    { name: "Prof. Dana Fischer", slug: "prof-dana-fischer", image: "/images/placeholder-speaker.jpg", affiliation: "ETH Zurich, Switzerland" },
  ],

  /** Conference schedule */
  schedule: {
    days: [
      {
        label: "Day-01",
        date: site.dates.day1,
        items: [
          ["08:00-09:00", "Registration"],
          ["09:00-09:30", "Opening Ceremony and Introduction"],
          ["09:30-10:30", "Keynote Session I"],
          ["10:30-11:00", "Refreshment Break"],
          ["11:00-12:30", "Keynote Session II"],
          ["12:30-13:30", "Lunch"],
          ["13:30-15:00", "Break Out Session I"],
          ["15:00-15:30", "Refreshment Break"],
          ["15:30-18:00", "Break Out Session II"],
        ],
      },
      {
        label: "Day-02",
        date: site.dates.day2,
        items: [
          ["09:00-10:30", "Keynote Session III"],
          ["10:30-11:00", "Refreshment Break"],
          ["11:00-12:30", "Break Out Session III"],
          ["12:30-13:30", "Lunch"],
          ["13:30-15:00", "Poster Presentations"],
          ["15:00-15:30", "Refreshment Break"],
          ["15:30-18:00", "Break Out Session IV"],
        ],
      },
      {
        label: "Day-03",
        date: site.dates.day3,
        items: [
          ["09:00-10:30", "Keynote Session IV"],
          ["10:30-11:00", "Refreshment Break"],
          ["11:00-12:30", "Break Out Session V"],
          ["12:30-13:30", "Lunch"],
          ["13:30-15:00", "Break Out Session VI"],
          ["15:00-15:30", "End Note Session and Closing Ceremony"],
        ],
      },
    ],
  },

  /** Past conferences shown on home page */
  pastConferences: [
    {
      label: `${site.acronym} Previous Year`,
      dates: "Month DD - DD, Previous Year",
      bookUrl: "#",
      programUrl: "#",
      galleryUrl: "/gallery/2025",
      speakersUrl: "#",
      location: "Previous City, Country",
    },
    {
      label: `${site.acronym} Year Before`,
      dates: "Month DD - DD, Year Before",
      bookUrl: "#",
      programUrl: "#",
      galleryUrl: "#",
      speakersUrl: "#",
      location: "Another City, Country",
    },
    {
      label: `${site.acronym} Two Years Prior`,
      dates: "Month DD - DD, Two Years Prior",
      bookUrl: "#",
      programUrl: "#",
      galleryUrl: "#",
      speakersUrl: "#",
      location: "Yet Another City, Country",
    },
  ],

  /** Past edition highlights stats */
  highlights: {
    speakers: "100+",
    countries: "30+",
    universities: "80+",
  },
} as const;
