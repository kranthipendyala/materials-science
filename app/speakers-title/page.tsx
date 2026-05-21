import type { Metadata } from 'next';
import PageBanner from '@/components/PageBanner';
import RightSidebar from '@/components/RightSidebar';
import { PLACEHOLDER } from '@/lib/dummy-data';
import { getCmsSpeakers, getConferenceData, toSpeakerPhoto, getCurrentEditionYear, toSlug } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';
import Link from 'next/link';

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData().catch(() => null);
  const confName = conf?.shortname || '';
  return buildMetadata({
    title: `Speaker Title${confName ? ` | ${confName}` : ''}`,
    description: 'Speaker title page for the International Conference on Materials Science and Engineering.',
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
    : 'Materials Science Consultant, United States';
  const speakerPhoto = hasData ? toSpeakerPhoto(cmsSpeaker.photo) : PLACEHOLDER.speaker;
  const speakerBio = hasData
    ? cmsSpeaker.biography
    : "Dr. Wane has a PhD in Materials Science as well as a master's degree from the University of South Florida, with undergraduate degrees in Nutrition and Materials Science from Brooklyn College and the Downstate Medical Center College of Materials Science. After 32 years of practice, Dr. Wane has retired from PHSC and now focuses on the role of Materials Science Consultant. He functions as a subject matter expert and contributor to materials science textbooks, continues to serve as an editorial board member and peer reviewer for several journal publications, and is a recognised member of leading materials science honor societies.";
  const presentationTitle = programEdition?.title || 'Charting in the clinical setting: SOAP, COWs, AI, and beyond!';
  const presentationAbstract = programEdition?.abstract || "We will explore the transition of clinical and population health documentation focusing on pre-technology (narrative + SOAP), emerging technology (COWs and EHR), and future technology (AI) during this conversation. While the integrity of the medical record continues to be paramount in legal terms, there has been a noticeable adaptive change in how documentation is performed across materials science and clinical settings. Materials science education prepares practitioners to maintain accurate, ethical, and equitable documentation. With technology comes great responsibility in safeguarding the accuracy and integrity of population health data. We will first revisit the historical foundations of clinical and surveillance notes, then move along a timeline into present-day practice, and finally consider what the future will hold for documentation in materials science in the 21st century and beyond.";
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
                    <img alt={`Speaker at International Conference on Materials Science and Engineering 2027 - ${speakerName}`} title={presentationTitle} src={speakerPhoto} className="img-responsive" />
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
    </>
  );
}
