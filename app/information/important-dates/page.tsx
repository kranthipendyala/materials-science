import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getInformationPages } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'important-dates',
    canonical: '/information/important-dates',
    fallbackTitle: 'Important Dates',
    fallbackDescription: 'Key conference dates including abstract submission deadlines and registration deadlines.',
  });
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const month = d.toLocaleDateString('en-US', { month: 'long' });
    const day = String(d.getDate()).padStart(2, '0');
    const year = d.getFullYear();
    return `${month} ${day}, ${year}`;
  } catch {
    return dateStr;
  }
}

// Hardcoded fallback data
const fallback = {
  conferenceDates: 'March 19-21, 2026',
  abstractOpens: 'March 27, 2025',
  registrationOpens: 'March 28, 2025',
  earlyBird: 'February 28, 2026',
  abstractDeadlines: [
    { title: 'First Round Submission', date: 'November 26, 2025' },
    { title: 'Second Round Submission', date: 'January 29, 2026' },
    { title: 'Final Round Submission', date: 'February 26, 2026' },
  ],
  registrationDeadlines: [
    { title: 'Early Bird Registration', date: 'February 28, 2026' },
    { title: 'Mid Term Registration', date: 'March 10, 2026' },
    { title: 'On Spot Registration', date: 'March 19, 2026' },
  ],
};

export default async function ImportantDatesPage() {
  const infoPages = await getInformationPages();

  const confDate = infoPages?.conference_date;
  const deadlines = infoPages?.deadline_dates ?? [];

  const abstractDeadlines = deadlines
    .filter((d) => d.deadline_type === 'abstract')
    .sort((a, b) => a.priority - b.priority);
  const registrationDeadlines = deadlines
    .filter((d) => d.deadline_type === 'registration')
    .sort((a, b) => a.priority - b.priority);

  const hasConferenceDate = !!confDate?.conference_date;
  const hasAbstractDeadlines = abstractDeadlines.length > 0;
  const hasRegistrationDeadlines = registrationDeadlines.length > 0;

  return (
    <>
      <PageBanner
        title="Important Dates"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Important Dates' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">

              <div className="row">
                <div className="col-md-4">
                  <h4 className="imp-b-head"> Conference Dates </h4>
                  <div className="imp-content-box">
                    <p className="font-weight-600"> {hasConferenceDate ? confDate!.conference_date : fallback.conferenceDates} </p>
                    <p> <b>Abstract Submission Opens:</b> <br />{hasConferenceDate && confDate!.abstract_dt ? formatDate(confDate!.abstract_dt) : fallback.abstractOpens} </p>
                    <p> <b>Registration Opens:</b> <br /> {hasConferenceDate && confDate!.register_dt ? formatDate(confDate!.register_dt) : fallback.registrationOpens} </p>
                    <p> <b>Early Bird Registration:</b> <br /> {hasRegistrationDeadlines ? formatDate(registrationDeadlines[0].deadline_dt) : fallback.earlyBird} </p>
                  </div>
                </div>

                <div className="col-md-4">
                  <h4 className="imp-b-head2"> Registrations Deadline </h4>
                  <div className="imp-content-box">
                    {hasRegistrationDeadlines ? (
                      registrationDeadlines.map((d) => (
                        <p key={d.deadline_id}> <b> {d.title}:</b> <br />{formatDate(d.deadline_dt)}</p>
                      ))
                    ) : (
                      fallback.registrationDeadlines.map((d, i) => (
                        <p key={i}> <b> {d.title}:</b> <br />{d.date}</p>
                      ))
                    )}
                  </div>
                </div>

                <div className="col-md-4">
                  <h4 className="imp-b-head3"> Abstract Deadline </h4>
                  <div className="imp-content-box">
                    {hasAbstractDeadlines ? (
                      abstractDeadlines.map((d) => (
                        <p key={d.deadline_id}> <b> {d.title}:</b> <br />{formatDate(d.deadline_dt)}</p>
                      ))
                    ) : (
                      fallback.abstractDeadlines.map((d, i) => (
                        <p key={i}> <b> {d.title}:</b> <br />{d.date}</p>
                      ))
                    )}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/information/important-dates" title="Important Dates" breadcrumbTitle="Important Dates" />
    </>
  );
}
