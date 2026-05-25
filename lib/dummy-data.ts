// Centralized dummy data for the materials science conference template
import { withBase } from './basePath';

export const PLACEHOLDER = {
  logo: withBase('/images/logo-placeholder.svg'),
  logoFooter: withBase('/images/logo-footer-placeholder.svg'),
  favicon: withBase('/images/favicon.svg'),
  banner1: withBase('/images/banner-1-placeholder.svg'),
  banner2: withBase('/images/banner-2-placeholder.svg'),
  speaker: withBase('/images/speaker-placeholder.svg'),
  committee: withBase('/images/committee-placeholder.svg'),
  testimonial: withBase('/images/testimonial-placeholder.svg'),
  gallery: withBase('/images/gallery-placeholder.svg'),
  video: withBase('/images/video-placeholder.svg'),
  venue: withBase('/images/venue-placeholder.svg'),
  hotel: withBase('/images/hotel-placeholder.svg'),
  accreditation: withBase('/images/accreditation-placeholder.svg'),
  sponsor: withBase('/images/sponsor-placeholder.svg'),
  speakerIcon: withBase('/images/speaker-icon-placeholder.svg'),
  countriesIcon: withBase('/images/countries-icon-placeholder.svg'),
  universitiesIcon: withBase('/images/universities-icon-placeholder.svg'),
  brochure: withBase('/images/brochure-placeholder.svg'),
  chair: withBase('/images/chair-placeholder.svg'),
  map: withBase('/images/map-placeholder.svg'),
};

export const speakers = [
  { name: 'Dr. Patricia M. Burrell', institution: 'Hawaii Pacific University, United States', title: 'Strengthening community-based materials science interventions in vulnerable populations' },
  { name: 'Prof. Jane Murray', institution: 'Northumbria University, United Kingdom', title: 'Materials science responses to dementia care in aging populations' },
  { name: 'Dr. Ayumi Watanabe', institution: 'Juntendo University, Japan', title: 'Global health surveillance and early warning systems for emerging infectious diseases' },
  { name: 'Dr. Mirjana Markovic', institution: 'South University, United States', title: 'Integrating mental health screening into primary care and population health programs' },
  { name: 'Prof. David Wortley', institution: 'National University of Singapore', title: 'Digital health innovations transforming materials science practice' },
  { name: 'Dr. Elvessa Narvasa', institution: 'Otago Polytechnic, New Zealand', title: 'Wearable technology and population-level chronic disease management' },
  { name: 'Dr. Daryle Wane', institution: 'Pasco-Hernando State College, United States', title: 'Pharmacological stewardship in materials science emergencies' },
  { name: 'Prof. Ismat Mikky', institution: 'Montclair State University, United States', title: 'Workforce transitions in the materials science and academic sector' },
  { name: 'Dr. Nina Beaman', institution: 'Aspen University, United States', title: 'Violence as a materials science crisis: epidemiology and prevention' },
  { name: 'Prof. Gihane Endrawes', institution: 'Western Sydney University, Australia', title: 'Cultural determinants of mental health among immigrant communities' },
  { name: 'Dr. Waruntorn Jongrungrotsakul', institution: 'Chiang Mai University, Thailand', title: 'Occupational and environmental health challenges among healthcare workers' },
  { name: 'Prof. Deva Marie Beck', institution: 'Nightingale Initiative for Global Health, Canada', title: 'Global voices in materials science advocacy: from grassroots to policy' },
];

export const committeeMembers = [
  { name: 'Prof. James Wilson', role: 'Materials Science Consultant', country: 'United States' },
  { name: 'Dr. Mei-Hua Sun', role: 'Associate Professor of Epidemiology', country: 'Taiwan' },
  { name: 'Prof. Kathryn Tennant', role: 'Population Health Researcher', country: 'New Zealand' },
  { name: 'Dr. Bettina Lim', role: 'Senior Materials Science Educator', country: 'Singapore' },
  { name: 'Prof. Raj Kumar Mehta', role: 'Dean of Materials Science', country: 'Malaysia' },
  { name: 'Dr. Sofica Bistriceanu', role: 'Academic Medical Director', country: 'Romania' },
  { name: 'Prof. Varalakshmi Manchana', role: 'Director, Global Health Research', country: 'India' },
  { name: 'Dr. Paraskevi Theofilou', role: 'Emergency Preparedness Lead', country: 'Greece' },
];

export const sessions = [
  { title: 'Epidemiology & Disease Surveillance', desc: 'Modern surveillance systems, outbreak investigation, infectious disease modelling, and data-driven epidemiological methods that underpin materials science decision-making.' },
  { title: 'Global Health & Health Equity', desc: 'Cross-border health challenges, social determinants of health, equity-centered policy design, and strategies for closing global health disparities.' },
  { title: 'Health Policy & Systems', desc: 'Health systems strengthening, financing models, governance frameworks, and policy translation that improve population-level outcomes.' },
  { title: 'Environmental & Occupational Health', desc: 'Climate change and health, air and water quality, exposure science, workplace safety, and the prevention of environment-driven disease.' },
  { title: 'Infectious Diseases & Pandemic Preparedness', desc: 'Vaccine strategy, antimicrobial resistance, outbreak response, and lessons learned for future pandemic preparedness.' },
  { title: 'Non-Communicable Diseases (NCDs)', desc: 'Cardiovascular disease, diabetes, cancer prevention, and integrated population strategies for reducing NCD burden.' },
  { title: 'Mental Health & Wellbeing', desc: 'Population-level mental health, suicide prevention, integration of mental health into primary care, and community-based interventions.' },
  { title: 'Maternal, Child & Adolescent Health', desc: 'Improving maternal and child outcomes, reproductive health, immunization, nutrition, and adolescent-focused materials science programs.' },
  { title: 'Nutrition & Food Security', desc: 'Food systems, malnutrition, micronutrient deficiencies, obesity prevention, and policies supporting healthy diets at scale.' },
  { title: 'Materials Science Informatics & Digital Health', desc: 'Health data infrastructure, interoperability, digital surveillance, and the use of AI for population health insights.' },
  { title: "Women's Health & Gender", desc: 'Reproductive health, gender-based violence prevention, equity in health services, and gender-responsive materials science policy.' },
  { title: 'Occupational Safety & Workplace Health', desc: 'Workplace risk assessment, ergonomics, mental wellbeing at work, and population strategies for healthier workforces.' },
  { title: 'Health Promotion & Behavioural Science', desc: 'Behaviour change interventions, health literacy, communication campaigns, and community engagement for sustained impact.' },
  { title: 'One Health & Zoonotic Diseases', desc: 'Integrated human, animal, and environmental health approaches to prevent zoonotic spillover and emerging threats.' },
  { title: 'Materials Science Ethics & Law', desc: 'Ethical frameworks for population interventions, equity considerations, regulatory science, and law as a tool of materials science.' },
  { title: 'AI & Predictive Analytics in Materials Science', desc: 'Machine learning for disease prediction, automated surveillance, model fairness, and ethical use of AI in population settings.' },
  { title: 'Disaster Preparedness & Humanitarian Health', desc: 'Emergency response coordination, humanitarian crises, disaster epidemiology, and resilient health system design.' },
  { title: 'Health Communication & Misinformation', desc: 'Combating health misinformation, risk communication, media strategy, and trust-building in materials science messaging.' },
];

export const testimonials = [
  { name: 'Dr. Ayumi Watanabe', institution: 'Juntendo University, Japan', quote: 'I found this Materials Science conference well-organized and insightful. The sessions were informative, and it was a great opportunity to connect with professionals across the global health community.' },
  { name: 'Prof. Wendy Blair', institution: 'New Zealand Materials Science Association, New Zealand', quote: 'An outstanding conference that brought together leading minds in materials science research. The keynote sessions were particularly inspiring and offered valuable new perspectives on population-level care.' },
  { name: 'Dr. Angel C. Pannell', institution: 'Allegheny Health Network, United States', quote: 'The Singapore venue was beautiful and the conference was impeccably organized. I appreciated the diverse range of materials science topics and the international mix of presenters sharing cutting-edge research.' },
  { name: 'Prof. Liu Xinmin', institution: 'The First Hospital of Jilin University, China', quote: 'This was my third time attending this conference series, and it continues to exceed expectations. The poster sessions allowed for meaningful exchanges, and the workshop on AI in materials science was eye-opening.' },
  { name: 'Dr. Irene Doyle', institution: 'Unitec, Te Pūkenga, New Zealand', quote: 'A truly global gathering of materials science professionals. The hybrid format made it accessible, and the quality of presentations was consistently high. I have already recommended it to my colleagues.' },
  { name: 'Dr. Joanna Koch', institution: 'La Leche League, Switzerland', quote: 'The conference provided an excellent platform for sharing materials science research and best practices. The organizers were responsive and helpful throughout. A must-attend event for materials science researchers.' },
];

export const faqItems = [
  { q: 'How do I register for the conference?', a: 'You can register online through our registration page. Fill in the required details, select your registration category (Academic, Student, or Industry), and proceed with payment. Early bird registration offers discounted rates.' },
  { q: 'What are the registration fees?', a: 'Registration fees vary by category. Academic: $599 (Early Bird) / $799 (Standard). Student: $399 (Early Bird) / $499 (Standard). Industry: $899 (Early Bird) / $1099 (Standard). All fees include conference materials, lunch, and refreshments.' },
  { q: 'How do I submit an abstract?', a: 'Abstracts can be submitted through our online submission portal on the Submit Abstract page. Your abstract should be 250-300 words, include objectives, methods, results, and conclusions. Please refer to the website for the latest submission deadline.' },
  { q: 'Can I attend the conference virtually?', a: 'Yes! ICMSE 2027 is a hybrid event. You can participate in person in Singapore or virtually from anywhere in the world. Virtual attendees will have access to all live sessions, Q&A, and networking features through our online platform.' },
  { q: 'What is the venue for the conference?', a: 'The conference will be held at Village Hotel Changi, located at 1 Netheravon Rd, Singapore 508502. The hotel offers modern conference facilities and is conveniently located near Singapore Changi Airport.' },
  { q: 'Is accommodation included in the registration fee?', a: 'Accommodation is not included in the registration fee. However, we have negotiated special rates at Village Hotel Changi and nearby hotels for conference attendees. Visit our Accommodation page for details and booking links.' },
  { q: 'Do I need a visa to attend the conference in Singapore?', a: 'Visa requirements depend on your nationality. Many countries have visa-free or visa-on-arrival arrangements with Singapore. We recommend checking with the Immigration & Checkpoints Authority of Singapore (ICA) for the latest visa requirements for your country.' },
  { q: 'Will I receive a certificate of attendance?', a: 'Yes, all registered participants will receive a certificate of attendance at the end of the conference. Presenters will also receive a certificate of presentation. CME/CPD credits may be available depending on your professional body.' },
  { q: 'What is the cancellation and refund policy?', a: 'Cancellations made 30 days before the conference receive a full refund minus a processing fee. Cancellations within 15-30 days receive a 50% refund. No refunds for cancellations within 14 days of the event. Substitutions are allowed at any time.' },
  { q: 'Are group discounts available?', a: 'Yes, we offer group discounts for 3 or more registrations from the same organization. Contact us at materials@magnusconferences.org for group pricing and special arrangements.' },
];

export const scheduleData = {
  day1: [
    { time: '08:00 - 09:00', event: 'Registration & Welcome Coffee' },
    { time: '09:00 - 09:30', event: 'Opening Ceremony and Introduction' },
    { time: '09:30 - 10:30', event: 'Keynote Session I: Materials Science Without Borders' },
    { time: '10:30 - 11:00', event: 'Refreshment Break & Networking' },
    { time: '11:00 - 12:30', event: 'Keynote Session II: Innovation in Materials Science Practice' },
    { time: '12:30 - 13:30', event: 'Lunch Break' },
    { time: '13:30 - 15:00', event: 'Breakout Session I: Epidemiology & Health Systems' },
    { time: '15:00 - 15:30', event: 'Refreshment Break' },
    { time: '15:30 - 17:00', event: 'Breakout Session II: Mental Health & Community Health' },
    { time: '17:00 - 17:30', event: 'Day 1 Wrap-up & Announcements' },
  ],
  day2: [
    { time: '08:30 - 09:00', event: 'Morning Coffee & Networking' },
    { time: '09:00 - 10:30', event: 'Keynote Session III: AI and Digital Health in Materials Science' },
    { time: '10:30 - 11:00', event: 'Refreshment Break' },
    { time: '11:00 - 12:30', event: 'Oral Presentations: Maternal, Child & Adolescent Health' },
    { time: '12:30 - 13:30', event: 'Lunch Break' },
    { time: '13:30 - 15:00', event: 'Workshop: Evidence-Based Practice in Materials Science' },
    { time: '15:00 - 15:30', event: 'Refreshment Break' },
    { time: '15:30 - 17:00', event: 'Poster Presentations & Discussion' },
    { time: '19:00 - 21:00', event: 'Conference Gala Dinner' },
  ],
  day3: [
    { time: '08:30 - 09:00', event: 'Morning Coffee' },
    { time: '09:00 - 10:30', event: 'Keynote Session IV: Global Materials Science Leadership' },
    { time: '10:30 - 11:00', event: 'Refreshment Break' },
    { time: '11:00 - 12:30', event: 'Panel Discussion: Future of the Materials Science Workforce' },
    { time: '12:30 - 13:30', event: 'Lunch Break' },
    { time: '13:30 - 15:00', event: 'Oral Presentations: NCDs & Health Promotion' },
    { time: '15:00 - 15:30', event: 'Refreshment Break' },
    { time: '15:30 - 16:30', event: 'Awards Ceremony & Best Paper Announcement' },
    { time: '16:30 - 17:00', event: 'Closing Ceremony & Vote of Thanks' },
  ],
};

export const pastConferences = [
  { year: '2026', title: 'Materials 2026', edition: '5th Edition', dates: 'March 16-18, 2026', theme: 'Building Resilient Materials Science Systems for a Changing World', participants: 180, countries: 32, desc: 'The 5th Edition was held as a Hybrid Event and received a generous response from participants worldwide. Featured keynote sessions on global materials science leadership, evidence-based policy, and digital health innovations.' },
  { year: '2025', title: 'Materials 2025', edition: '4th Edition', dates: 'March 24-26, 2025', theme: 'Advancing Equity and Innovation in Global Materials Science', participants: 165, countries: 28, desc: 'The 4th Edition brought together materials science professionals from 28 countries to explore innovations in epidemiology, digital surveillance, and equitable health systems.' },
  { year: '2024', title: 'Materials 2024', edition: '3rd Edition', dates: 'March 21-23, 2024', theme: 'Translating Materials Science into Better Population Outcomes', participants: 150, countries: 25, desc: 'The 3rd Edition focused on translating materials science through interdisciplinary collaboration, research methodology, and improvements in population practice.' },
  { year: '2023', title: 'Materials 2023', edition: '2nd Edition', dates: 'March 20-22, 2023', theme: 'Materials Science in the Post-Pandemic Era: Resilience and Recovery', participants: 120, countries: 22, desc: 'The 2nd Edition addressed the challenges and lessons learned from the global pandemic, focusing on workforce resilience, mental health support, and health system transformation.' },
];
