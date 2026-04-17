// ============================================================
// PAST EVENTS CONTENT
// Edit this file to customize the past events data.
// ============================================================

import { site } from "../site";

export const pastEventsContent = {
  /** Past conferences with tabs (PastConferences component) */
  conferences: [
    {
      year: "Previous Year",
      location: "City A, Country A",
      description: `We are thrilled to announce the successful conclusion of the previous edition of ${site.siteName}, held in City A, Country A. The conference brought together researchers, practitioners, and industry experts from around the world for enriching knowledge exchange and dynamic discussions.`,
      committee: [
        { name: "Dr. Alex Morgan", affiliation: "University of Research, United States" },
        { name: "Prof. Jamie Lee", affiliation: "Institute of Technology, United Kingdom" },
        { name: "Dr. Sam Rivera", affiliation: "National University, Germany" },
        { name: "Prof. Taylor Chen", affiliation: "Academy of Sciences, China" },
      ],
      speakers: [
        { name: "Dr. Jordan Blake", affiliation: "Research Institute, France" },
        { name: "Prof. Casey Kim", affiliation: "Seoul National University, South Korea" },
        { name: "Dr. Robin Patel", affiliation: "University of Melbourne, Australia" },
        { name: "Prof. Dana Fischer", affiliation: "ETH Zurich, Switzerland" },
      ],
      posterPresenters: [
        { name: "Dr. Avery Quinn", affiliation: "Technical University, Australia" },
        { name: "Dr. Morgan Park", affiliation: "Innovation Lab, Canada" },
      ],
      links: [
        { label: "Abstract Book", href: "#" },
        { label: "Program PDF", href: "#" },
        { label: "Full Gallery", href: "/gallery/2025" },
        { label: "Speakers", href: "#" },
      ],
    },
    {
      year: "Two Years Prior",
      location: "City B, Country B",
      description: `The previous edition took place in City B, Country B. The conference brought together leading experts to discuss cutting-edge research and innovations.`,
      committee: [],
      speakers: [],
      posterPresenters: [],
      links: [
        { label: "Abstract Book", href: "#" },
        { label: "Program PDF", href: "#" },
        { label: "Full Gallery", href: "#" },
        { label: "Speakers", href: "#" },
      ],
    },
    {
      year: "Three Years Prior",
      location: "City C, Country C",
      description: `An earlier edition took place in City C, Country C, gathering professionals from around the globe.`,
      committee: [],
      speakers: [],
      posterPresenters: [],
      links: [
        { label: "Abstract Book", href: "#" },
        { label: "Program PDF", href: "#" },
        { label: "Full Gallery", href: "#" },
        { label: "Speakers", href: "#" },
      ],
    },
  ],

  /** Past event detail page (e.g. /past-events/2025) */
  pastEvent2025: {
    editionTitle: "Previous Edition of International Conference on",
    disciplineTitle: "Your Discipline",
    dateLocation: "Month DD-DD, Previous Year | City, Country",
    aboutText: [
      `We are thrilled to announce the successful conclusion of the <strong>previous edition of the International Conference on Your Discipline</strong>, held in <strong>City, Country</strong>. The conference brought together <strong>researchers, practitioners, industry experts, and academicians</strong> from around the world for enriching knowledge exchange, insightful presentations, and dynamic discussions.`,
      `The enthusiastic participation, quality of research shared, and collaborative spirit of all attendees played a pivotal role in making this edition a great success.`,
    ],
    scientificProgram: [
      { type: "Keynote Presentation", title: "Advances in Research Methodology", speaker: "Dr. Alex Morgan", affiliation: "University of Research, United States" },
      { type: "Keynote Presentation", title: "Innovation in Applied Sciences", speaker: "Prof. Jamie Lee", affiliation: "Institute of Technology, United Kingdom" },
      { type: "Keynote Presentation", title: "Future Trends and Emerging Technologies", speaker: "Dr. Sam Rivera", affiliation: "National University, Germany" },
      { type: "Keynote Presentation", title: "Interdisciplinary Approaches to Problem Solving", speaker: "Prof. Taylor Chen", affiliation: "Academy of Sciences, China" },
    ],
    committeeMembers: [
      { name: "Dr. Alex Morgan", image: "/images/placeholder-speaker.jpg", affiliation: "University of Research, United States" },
      { name: "Prof. Jamie Lee", image: "/images/placeholder-speaker.jpg", affiliation: "Institute of Technology, United Kingdom" },
      { name: "Dr. Sam Rivera", image: "/images/placeholder-speaker.jpg", affiliation: "National University, Germany" },
      { name: "Prof. Taylor Chen", image: "/images/placeholder-speaker.jpg", affiliation: "Academy of Sciences, China" },
      { name: "Dr. Jordan Blake", image: "/images/placeholder-speaker.jpg", affiliation: "Research Institute, France" },
      { name: "Prof. Casey Kim", image: "/images/placeholder-speaker.jpg", affiliation: "Seoul National University, South Korea" },
    ],
    speakers: [
      { name: "Dr. Robin Patel", image: "/images/placeholder-speaker.jpg", affiliation: "University of Melbourne, Australia" },
      { name: "Prof. Dana Fischer", image: "/images/placeholder-speaker.jpg", affiliation: "ETH Zurich, Switzerland" },
      { name: "Dr. Avery Quinn", image: "/images/placeholder-speaker.jpg", affiliation: "Technical University, Canada" },
      { name: "Dr. Morgan Park", image: "/images/placeholder-speaker.jpg", affiliation: "Innovation Lab, Japan" },
      { name: "Prof. Riley Brooks", image: "/images/placeholder-speaker.jpg", affiliation: "Stanford University, United States" },
      { name: "Dr. Harper Lane", image: "/images/placeholder-speaker.jpg", affiliation: "University of Cambridge, United Kingdom" },
      { name: "Prof. Skyler Watts", image: "/images/placeholder-speaker.jpg", affiliation: "TU Munich, Germany" },
      { name: "Dr. Reese Cooper", image: "/images/placeholder-speaker.jpg", affiliation: "University of Toronto, Canada" },
    ],
    galleryAlbums: [
      { year: "Prev Year", title: "Conference Gallery", location: "City, Country", photoCount: 50, image: "/images/placeholder-gallery.jpg" },
      { year: "Prev Year", title: "Conference Gallery", location: "City, Country", photoCount: 50, image: "/images/placeholder-gallery.jpg" },
      { year: "Prev Year", title: "Conference Gallery", location: "City, Country", photoCount: 50, image: "/images/placeholder-gallery.jpg" },
      { year: "Prev Year", title: "Conference Gallery", location: "City, Country", photoCount: 50, image: "/images/placeholder-gallery.jpg" },
    ],
    videoHighlights: [
      { id: "dQw4w9WgXcQ", title: "Conference Highlights", date: "Previous Year" },
      { id: "dQw4w9WgXcQ", title: "Conference Reviews", date: "Previous Year" },
    ],
  },

  /** Past events listing page */
  pastEventsListing: [
    {
      dateLabel: { month: "Mon", days: "DD-DD" },
      dateDisplay: "Month DD-DD, Previous Year",
      title: "Previous Edition of International Conference on Your Discipline | City, Country",
      text: `The previous edition explored the latest advances under the theme "${site.theme}".`,
      bookImage: "/images/placeholder-gallery.jpg",
      programImage: "/images/placeholder-gallery.jpg",
      galleryLabel: "Gallery",
      speakersLabel: "Speakers",
    },
  ],

  /** Gallery page albums */
  galleryAlbums: [
    { year: "Prev Year", title: `${site.acronym} Previous Year`, location: "City, Country", slug: "2025", image: "/images/placeholder-gallery.jpg" },
    { year: "Year Before", title: `${site.acronym} Year Before`, location: "City, Country", slug: "2025", image: "/images/placeholder-gallery.jpg" },
    { year: "Earlier Year", title: `${site.acronym} Earlier Year`, location: "City, Country", slug: "2025", image: "/images/placeholder-gallery.jpg" },
  ],

  /** Photo gallery on home page */
  homeGalleryAlbums: [
    { year: "Prev Year", title: "A Memorable Group Photo", image: "/images/placeholder-gallery.jpg" },
    { year: "Year Before", title: "Conference Highlights", image: "/images/placeholder-gallery.jpg" },
    { year: "Earlier Year", title: "Networking Event", image: "/images/placeholder-gallery.jpg" },
    { year: "First Edition", title: "Opening Ceremony", image: "/images/placeholder-gallery.jpg" },
  ],

  /** Video carousel */
  videos: [
    { id: "dQw4w9WgXcQ", title: "Conference Highlights", duration: "05:00" },
    { id: "dQw4w9WgXcQ", title: "Event Overview", duration: "03:30" },
    { id: "dQw4w9WgXcQ", title: "Conference Reviews", duration: "10:00" },
    { id: "dQw4w9WgXcQ", title: "Speaker Testimonials", duration: "08:00" },
  ],

  /** Testimonials carousel */
  testimonials: [
    { name: "Dr. Alex Morgan", affiliation: "University of Research, United States", image: "/images/placeholder-speaker.jpg", quote: "An outstanding conference that brought together brilliant minds from around the world. The sessions were incredibly insightful and the networking opportunities were invaluable." },
    { name: "Prof. Jamie Lee", affiliation: "Institute of Technology, United Kingdom", image: "/images/placeholder-speaker.jpg", quote: "The conference was superbly organized. The quality of presentations and the diversity of research topics made it a truly enriching experience." },
    { name: "Dr. Sam Rivera", affiliation: "National University, Germany", image: "/images/placeholder-speaker.jpg", quote: "I was impressed by the caliber of speakers and the breadth of topics covered. This conference has become a must-attend event in our field." },
    { name: "Prof. Taylor Chen", affiliation: "Academy of Sciences, China", image: "/images/placeholder-speaker.jpg", quote: "A fantastic platform for sharing research and building collaborations. I look forward to participating in the next edition." },
    { name: "Dr. Jordan Blake", affiliation: "Research Institute, France", image: "/images/placeholder-speaker.jpg", quote: "The conference was well-organized with excellent sessions. It provided great opportunities for networking and knowledge exchange." },
    { name: "Prof. Casey Kim", affiliation: "Seoul National University, South Korea", image: "/images/placeholder-speaker.jpg", quote: "I thoroughly enjoyed the conference. The presentations were of high quality and the discussions were stimulating." },
  ],

  /** Testimonials/reviews page */
  testimonialsPage: {
    videoId: "dQw4w9WgXcQ",
    videoTitle: "Conference Reviews",
    items: [
      { name: "Dr. Robin Patel", affiliation: "University of Melbourne, Australia", image: "/images/placeholder-speaker.jpg", text: "I am writing to express my sincere gratitude for the opportunity to present my work. The conference was incredibly well-organized and provided a fantastic platform for researchers and professionals from around the world to share their ideas and connect with each other. I look forward to participating in the next conference." },
      { name: "Prof. Dana Fischer", affiliation: "ETH Zurich, Switzerland", image: "/images/placeholder-speaker.jpg", text: "The conference exceeded my expectations in every way. From the quality of presentations to the networking events, everything was thoughtfully planned. A truly world-class academic conference." },
      { name: "Dr. Avery Quinn", affiliation: "Technical University, Canada", image: "/images/placeholder-speaker.jpg", text: "An excellent conference that fostered meaningful discussions and collaborations. The organizers did an outstanding job creating an environment conducive to knowledge sharing and professional growth." },
    ],
  },
} as const;
