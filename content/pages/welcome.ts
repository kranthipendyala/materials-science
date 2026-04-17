// ============================================================
// WELCOME MESSAGE CONTENT
// Edit this file to customize the welcome message.
// ============================================================

import { site } from "../site";

export const welcomeContent = {
  /** Welcome message author info */
  author: {
    name: "Conference Chair",
    affiliation: "University of Research",
    country: "Country",
    image: "/images/placeholder-speaker.jpg",
  },

  /** Welcome message heading */
  heading: "Dear Colleagues, Researchers, and Friends",

  /** Welcome message paragraphs */
  paragraphs: [
    `It gives us great pleasure to welcome you to the ${site.edition} of the International Conference on Your Discipline, a remarkable event which brings together a unique and international mix of researchers, practitioners, industry professionals, leading universities and research institutions, making the conference a perfect platform to share experience, foster collaborations across industry and academia, and evaluate emerging technologies across the globe. The conference is scheduled to be held on ${site.dates.display}, in ${site.location.city}, a vibrant city known for its cultural heritage and innovation.`,
    `Over the last few decades, research in our field has unraveled a wealth of new insights and methodologies. The conference is designed to cover a variety of contemporary topics of interest to researchers and practitioners as well as other allied professionals. The program includes highly interactive and multidisciplinary sessions featuring the latest and most innovative areas of the discipline.`,
    `This global event will serve as an outstanding platform to share thoughts and exchange ideas on how to chart our journey forward to reach new heights. The strategic goal of the conference is to promote translational research and developmental activities across the full breadth of our discipline.`,
    `This event will bring together the most brilliant minds and provide a platform for sharing the latest advancements, techniques, and innovations. We hope you gain insight into novel, cutting-edge technologies from brilliant leaders, dedicated researchers, and talented student communities.`,
    `We extend a heartfelt welcome on this occasion and look forward to seeing you at the event!`,
  ],
} as const;
