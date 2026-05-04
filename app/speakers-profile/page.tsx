import PageBanner from '@/components/PageBanner';
import RightSidebar from '@/components/RightSidebar';
import PageJsonLd from '@/components/PageJsonLd';
import { PLACEHOLDER } from '@/lib/dummy-data';
import { getCmsSpeakers, toSpeakerPhoto, getCurrentEditionYear, toSlug } from '@/lib/cms';
import Link from 'next/link';

interface Props {
  params?: Promise<{ slug?: string }>;
  searchParams?: Promise<{ id?: string }>;
}

export default async function SpeakersProfilePage({ params, searchParams }: Props) {
  const [p, sp] = await Promise.all([
    params ? params : Promise.resolve({} as { slug?: string }),
    searchParams ? searchParams : Promise.resolve({} as { id?: string }),
  ]);
  const speakersData = await getCmsSpeakers();
  const currentYear = await getCurrentEditionYear();

  const allSpeakers = speakersData?.speakers ?? [];
  const targetId = sp.id ? parseInt(sp.id, 10) : null;
  const slug = p.slug;
  const cmsSpeaker = slug
    ? allSpeakers.find((s) => toSlug(s.name) === slug) ?? allSpeakers[0]
    : targetId
      ? allSpeakers.find((s) => s.speaker_id === targetId) ?? allSpeakers[0]
      : allSpeakers[0];

  // Determine display values, falling back to hardcoded content
  const hasData = !!cmsSpeaker;
  const speakerName = hasData ? cmsSpeaker.name : 'Daryle Wane';
  const speakerSub = hasData
    ? `${cmsSpeaker.affiliation || ''}, ${cmsSpeaker.country || ''}`.replace(/^, |, $/g, '')
    : 'Nurse Consultant, United States';
  const speakerPhoto = hasData ? toSpeakerPhoto(cmsSpeaker.photo) : PLACEHOLDER.speaker;
  const speakerBio = hasData
    ? cmsSpeaker.biography
    : "Dr. Wane has a PhD in Nursing Science as well as a master's degree from University of South Florida and is a Board-Certified Family Nurse Practitioner with undergraduate degrees in Nutrition and Nursing from Brooklyn College and Downstate Medical Center College of Nursing. After 32 years, Dr. Wane has retired from PHSC and now is focused on the role of Nurse Consultant. Functions as a SME and contributor to nursing textbooks, continues to serve as an editorial board member and peer reviewer for several journal publications, member of Sigma Theta Tau Nursing Honor society and a CCNE site evaluator.";

  // All active program editions, newest year first
  const programEditions = hasData
    ? (cmsSpeaker.program_editions?.filter((pe) => pe.status === 1) ?? [])
        .slice()
        .sort((a, b) => Number(b.conf_year) - Number(a.conf_year))
    : [];

  const hasProgramEntries = programEditions.length > 0;
  void currentYear;

  return (
    <>
      <PageBanner
        title={speakerName}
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
                    <img alt={`${speakerName}, Speaker at Nursing Conferences`} title={speakerName} src={speakerPhoto} className="img-responsive" />
                  </div>
                  <div className="titel">
                    <div className="name text-b-color">{speakerName}</div>
                    <div className="sub">{speakerSub}</div>
                  </div>
                </div>
                {speakerBio && (
                  <div className="text">
                    <h4 className="name"> Biography: </h4>
                    <div
                      style={{ textAlign: 'justify' }}
                      suppressHydrationWarning
                      dangerouslySetInnerHTML={{ __html: speakerBio }}
                    />
                  </div>
                )}
              </div>

              <div className="previous-box">
                <div className="comments">
                  {hasProgramEntries && programEditions.map((pe, index) => (
                    <div key={index} className="comment">
                      <div className="text">
                        <div className="year-count"> {pe.conf_year} </div>
                        <div className="point">{pe.presentation || 'Presentation'}</div>
                        <div className="text_holder">
                          <h5> Title : <Link href={`/program/scientific-program/${pe.conf_year}/${toSlug(pe.title)}`} title={pe.title} className="title-link">{pe.title}</Link></h5>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            <RightSidebar />

          </div>
        </div>
      </section>
      <PageJsonLd
        pathname={slug ? `/speaker/${slug}` : '/speakers-profile'}
        title={speakerName}
        breadcrumbTitle={speakerName}
        confYear={currentYear}
        parentBreadcrumb={slug ? { name: 'Speakers', pathname: `/speakers/${currentYear}` } : undefined}
      />
    </>
  );
}
