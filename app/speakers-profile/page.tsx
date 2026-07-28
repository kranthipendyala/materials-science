import type { Metadata } from 'next';
import PageBanner from '@/components/PageBanner';
import RightSidebar from '@/components/RightSidebar';
import PageJsonLd from '@/components/PageJsonLd';
import { PLACEHOLDER } from '@/lib/dummy-data';
import { getCmsSpeakers, getCmsSpeaker, getConferenceData, toSpeakerPhoto, getCurrentEditionYear, toSlug, type CmsSpeaker } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';
import { permanentRedirect } from 'next/navigation';
import Link from 'next/link';

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData().catch(() => null);
  const confName = conf?.shortname || '';
  return buildMetadata({
    title: `Speaker Profile${confName ? ` | ${confName}` : ''}`,
    description: 'View speaker profile information for the International Conference on Materials Science and Engineering.',
    canonical: '/speakers-profile',
    schemaCode: conf?.schema_code,
  });
}

interface Props {
  params?: Promise<{ slug?: string }>;
  searchParams?: Promise<{ id?: string }>;
}

export default async function SpeakersProfilePage({ params, searchParams }: Props) {
  const [p, sp] = await Promise.all([
    params ? params : Promise.resolve({} as { slug?: string }),
    searchParams ? searchParams : Promise.resolve({} as { id?: string }),
  ]);
  const currentYear = await getCurrentEditionYear();
  const slug = p.slug;
  const targetId = sp.id ? parseInt(sp.id, 10) : null;

  // Slug pages (/speaker/[slug]) fetch the single speaker by-slug (~5KB)
  // instead of pulling the full ~2.3MB list. The legacy no-slug
  // /speakers-profile route keeps its full-list lookup (by id, or first).
  let cmsSpeaker: CmsSpeaker | undefined;
  if (slug) {
    cmsSpeaker = (await getCmsSpeaker(slug)) ?? undefined;
    // Dead /speaker/{slug}: either the speaker is gone from the CMS (by-slug
    // 404s), or they're inactive. by-slug returns 200 regardless of status, so
    // the status check has to happen here — same role+status pair the listing
    // pages and both sitemaps use (is_speaker && an edition with status 1), and
    // the committee/program equivalents, since this route also serves people
    // linked from /scientific-committee and /program/scientific-program.
    // The old URL carries no year, so without a per-speaker map we 308 to the
    // live /speakers index grid. Active people never reach these branches.
    if (!cmsSpeaker) permanentRedirect('/speakers');
    const isActive =
      (cmsSpeaker.is_speaker && (cmsSpeaker.speaker_editions ?? []).some((e) => e.status === 1)) ||
      (cmsSpeaker.is_committee && (cmsSpeaker.committee_editions ?? []).some((e) => e.status === 1)) ||
      (cmsSpeaker.is_program && (cmsSpeaker.program_editions ?? []).some((e) => e.status === 1));
    if (!isActive) permanentRedirect('/speakers');
  } else {
    const speakersData = await getCmsSpeakers();
    const allSpeakers = speakersData?.speakers ?? [];
    cmsSpeaker = targetId
      ? allSpeakers.find((s) => s.speaker_id === targetId) ?? allSpeakers[0]
      : allSpeakers[0];
  }

  // Determine display values, falling back to hardcoded content
  const hasData = !!cmsSpeaker;
  const speakerName = hasData ? cmsSpeaker.name : 'Daryle Wane';
  const speakerSub = hasData
    ? `${cmsSpeaker.affiliation || ''}, ${cmsSpeaker.country || ''}`.replace(/^, |, $/g, '')
    : 'Materials Science Consultant, United States';
  const speakerPhoto = hasData ? toSpeakerPhoto(cmsSpeaker.photo) : PLACEHOLDER.speaker;
  const speakerBio = hasData
    ? cmsSpeaker.biography
    : "Dr. Wane has a PhD in Materials Science Science as well as a master's degree from the University of South Florida, with undergraduate degrees in Nutrition and Materials Science from Brooklyn College and the Downstate Medical Center College of Materials Science. After 32 years of practice, Dr. Wane has retired from PHSC and now focuses on the role of Materials Science Consultant. He functions as a subject matter expert and contributor to materials science textbooks, continues to serve as an editorial board member and peer reviewer for several journal publications, and is a recognised member of leading materials science honor societies.";

  // All active program editions, newest year first. Dedupe on
  // (conf_year, title) — the CMS sometimes carries two rows for the same
  // talk that differ only in `presentation` mode (e.g. "Keynote (In-
  // Person)" + "Poster (Virtual)"), which would render as visible
  // duplicates on the speaker profile.
  const seenEditions = new Set<string>();
  const programEditions = hasData
    ? (cmsSpeaker.program_editions?.filter((pe) => pe.status === 1) ?? [])
        .slice()
        .sort((a, b) => Number(b.conf_year) - Number(a.conf_year))
        .filter((pe) => {
          const key = `${pe.conf_year}|${(pe.title || '').trim().toLowerCase()}`;
          if (seenEditions.has(key)) return false;
          seenEditions.add(key);
          return true;
        })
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
                    <img alt={`${speakerName}, Speaker at Materials Science Conferences`} title={speakerName} src={speakerPhoto} className="img-responsive" />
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
