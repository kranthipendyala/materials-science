import type { Metadata } from 'next';
import { getCmsSpeakers, getConferenceData, toSpeakerPhoto, toSlug } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [data, conf] = await Promise.all([
    getCmsSpeakers().catch(() => null),
    getConferenceData().catch(() => null),
  ]);
  const shortname = data?.conference_shortname ?? 'CONF';
  const fullname = data?.conference_fullname ?? '';
  const speaker = data?.speakers?.find((s) => toSlug(s.name) === slug);
  if (!speaker) {
    return buildMetadata({ title: 'Speaker Not Found', description: '', canonical: `/speaker/${slug}` });
  }
  return buildMetadata({
    title: speaker.meta_title || `${speaker.name} | Speaker | ${shortname}`,
    description: speaker.meta_description || `${speaker.name} - ${speaker.affiliation || ''}, ${speaker.country || ''}`,
    keywords: speaker.meta_keywords || undefined,
    canonical: `/speaker/${slug}`,
    ogImage: toSpeakerPhoto(speaker.photo) || undefined,
    ogSiteName: fullname ? `${shortname} | ${fullname}` : undefined,
    schemaCode: conf?.schema_code,
  });
}

export { default } from '../../speakers-profile/page';
