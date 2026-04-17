// ============================================================
// IMPORTANT DATES CONTENT
// Edit this file to customize the important dates.
// ============================================================

import { site } from "../site";

export const importantDatesContent = {
  conferenceDates: {
    heading: "Conference Dates",
    mainDate: site.dates.display,
    items: [
      { label: "Abstract Submission Opens:", date: "Month DD, YYYY" },
      { label: "Registration Opens:", date: "Month DD, YYYY" },
      { label: "Early Bird Registration:", date: "Month DD, YYYY" },
    ],
  },
  registrationDeadlines: {
    heading: "Registrations Deadline",
    items: [
      { label: "Early Bird Registration:", date: "Month DD, YYYY" },
      { label: "Mid Term Registration:", date: "Month DD, YYYY" },
      { label: "On Spot Registration:", date: site.dates.day1 },
    ],
  },
  abstractDeadlines: {
    heading: "Abstract Deadline",
    items: [
      { label: "First Round Submission:", date: "Month DD, YYYY" },
      { label: "Second Round Submission:", date: "Month DD, YYYY" },
      { label: "Final Round Submission:", date: "Month DD, YYYY" },
    ],
  },
} as const;
