import type { Metadata } from 'next';
import PageBanner from '@/components/PageBanner';
import PageJsonLd from '@/components/PageJsonLd';
import RightSidebar from '@/components/RightSidebar';
import { PLACEHOLDER } from '@/lib/dummy-data';
import { getCmsSpeakers, getConferenceData, toSpeakerPhoto, getCurrentEditionYear, toSlug } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';
import Link from 'next/link';

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData().catch(() => null);
  return buildMetadata({
    title: 'Speakers',
    description: 'Conference speaker presentation details.',
    canonical: '/speakers-title',
    schemaCode: conf?.schema_code,
  });
}

interface Props {
  params?: Promise<{ year?: string; slug?: string }>;
  searchParams?: Promise<{ id?: string }>;
}

export default async function SpeakersTitlePage({ params, searchParams }: Props) {
  const [p, sp] = await Promise.all([
    params ? params : Promise.resolve({} as { year?: string; slug?: string }),
    searchParams ? searchParams : Promise.resolve({} as { id?: string }),
  ]);
  const [speakersData, latestYear] = await Promise.all([
    getCmsSpeakers(),
    getCurrentEditionYear(),
  ]);
  const year = p.year || latestYear;
  const titleSlug = p.slug;

  const allSpeakers = speakersData?.speakers ?? [];
  const targetId = sp.id ? parseInt(sp.id, 10) : null;

  // Find speaker whose program_editions contain title matching slug for year
  let cmsSpeaker = titleSlug
    ? allSpeakers.find((s) => s.program_editions?.some((pe) => pe.conf_year === year && pe.status === 1 && toSlug(pe.title) === titleSlug))
    : targetId
      ? allSpeakers.find((s) => s.speaker_id === targetId)
      : allSpeakers.find((s) => s.program_editions?.length > 0);
  if (!cmsSpeaker) cmsSpeaker = allSpeakers[0];

  const hasData = !!cmsSpeaker;
  const programEdition = hasData
    ? titleSlug
      ? cmsSpeaker.program_editions?.find((pe) => toSlug(pe.title) === titleSlug)
      : cmsSpeaker.program_editions?.find((pe) => pe.conf_year === year) ?? cmsSpeaker.program_editions?.[0]
    : null;

  // Display values with fallbacks
  const speakerName = hasData ? cmsSpeaker.name : 'Daryle Wane';
  const speakerSub = hasData
    ? `${cmsSpeaker.affiliation || ''}, ${cmsSpeaker.country || ''}`.replace(/^, |, $/g, '')
    : 'Nurse Consultant, United States';
  const speakerPhoto = hasData ? toSpeakerPhoto(cmsSpeaker.photo) : PLACEHOLDER.speaker;
  const speakerBio = hasData
    ? cmsSpeaker.biography
    : "Dr. Wane has a PhD in Public Health Science as well as a master's degree from University of South Florida and is a Board-Certified Family Nurse Practitioner with undergraduate degrees in Nutrition and Public Health from Brooklyn College and Downstate Medical Center College of Public Health. After 32 years, Dr. Wane has retired from PHSC and now is focused on the role of Nurse Consultant. Functions as a SME and contributor to public health textbooks, continues to serve as an editorial board member and peer reviewer for several journal publications, member of Sigma Theta Tau Public Health Honor society and a CCNE site evaluator.";
  const presentationTitle = programEdition?.title || 'Charting in the clinical setting: SOAP, COWs, AI, and beyond!';
  const presentationAbstract = programEdition?.abstract || "We will explore the transition of charting in the clinical setting focusing on pre technology (Narrative + SOAP), emerging technology (COWs) and future technology (AI) during this conversation. While the integrity of the chart (medical record) continues to be paramount in terms of legal terms, there has been a noticeable adaptive change in how charting is done in the clinical setting. In preparing nurses for their role in maintaining accurate documentation, public health education has assisted students in development of what one used to categorize as a \"nurse's note.\" And yet, with technology comes great responsibility in helping to maintain both the accuracy and integrity of documentation in the clinical setting. Like other changes in education ranging from the transition of no longer teaching cursive writing, the \"nurse's note\" has become part of the missing conversation in clinical practice. We will first focus on the historical aspect of the \"nurse's note,\" then using a timeline approach enter the present day and finally consider what the future will hold for the \"nurse's note\" in the 21st century and beyond.";
  const profileHref = hasData ? `/speaker/${toSlug(cmsSpeaker.name)}` : '/speakers';

  return (
    <>
      <PageBanner
        title={presentationTitle}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Speakers', href: '/speakers' },
          { label: speakerName },
        ]}
      />

      <section className="">
        <div className="container">
          <div className="row">
            <div className="col-md-8">
              <div className="speakers-box-lg">
                <div className="top">
                  <div className="icon">
                    <img alt={`Speaker at International Public Health Conference 2026 - ${speakerName}`} title={presentationTitle} src={speakerPhoto} className="img-responsive" />
                  </div>
                  <div className="titel">
                    <div className="name text-b-color"><Link href={profileHref} title={speakerName}>{speakerName}</Link></div>
                    <div className="sub">{speakerSub}</div>
                  </div>
                </div>
                <div className="text">
                  <h5>Title: {presentationTitle}</h5>

                  {presentationAbstract && (
                    <>
                      <h4 className="text-b-color"> Abstract: </h4>
                      <div
                        className=""
                        style={{ textAlign: 'justify' }}
                        suppressHydrationWarning
                        dangerouslySetInnerHTML={{ __html: presentationAbstract }}
                      />
                    </>
                  )}
                </div>

                {speakerBio && (
                  <div className="text">
                    <h4 className="text-b-color"> Biography: </h4>
                    <div
                      className=""
                      style={{ textAlign: 'justify' }}
                      suppressHydrationWarning
                      dangerouslySetInnerHTML={{ __html: speakerBio }}
                    />
                  </div>
                )}
              </div>
            </div>

            <RightSidebar />

          </div>
        </div>
      </section>
      <PageJsonLd pathname="/speakers-title" title="Speakers" breadcrumbTitle="Speakers" />
    </>
  );
}
