// ============================================================
// FAQ CONTENT
// Edit this file to customize the FAQ entries.
// ============================================================

import { site } from "../site";

export const faqContent = {
  items: [
    {
      question: "WHEN and WHERE",
      answer: `<p><strong>When will the conference take place?</strong><br/><strong>${site.edition} of International Conference on Your Discipline</strong> will be held during <strong>${site.dates.display}.</strong></p><p><strong>Where will the conference be held?</strong><br/>${site.acronym} ${site.dates.year} will be held in <strong>HYBRID MODE:</strong> Participants can join at <strong>${site.location.display}</strong> or <strong>Virtually.</strong></p>`,
    },
    {
      question: "REGISTRATION",
      answer: `<p><strong>How do I register for the conference?</strong><br/>You can register through our online registration page. Click the "Register" button in the navigation menu to access the registration form.</p><p><strong>What payment methods are accepted?</strong><br/>We accept major credit cards and bank transfers. All prices are listed in USD.</p>`,
    },
    {
      question: "ABSTRACT SUBMISSION",
      answer: `<p><strong>How do I submit an abstract?</strong><br/>Visit the "Submit Abstract" page and fill out the required form. You can upload your abstract file in PDF, DOC, DOCX or RTF format.</p><p><strong>What are the submission deadlines?</strong><br/>Please visit the "Important Dates" page for all submission deadlines.</p>`,
    },
    {
      question: "VIRTUAL PARTICIPATION",
      answer: `<p><strong>Can I attend virtually?</strong><br/>Yes! This conference is held in hybrid mode. You can choose to attend in-person or virtually when registering.</p><p><strong>What platform will be used for virtual attendance?</strong><br/>Registered virtual participants will receive meeting details including the platform link before the conference.</p>`,
    },
    {
      question: "ACCOMMODATION",
      answer: `<p><strong>Is accommodation included in the registration fee?</strong><br/>Accommodation is not included in the standard registration. However, we offer special rates at the conference venue hotel. Please visit the "Accommodation" page for details.</p>`,
    },
  ],
} as const;
