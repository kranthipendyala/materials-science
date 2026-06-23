import type { Metadata } from 'next';
import { getScientificSession, getConferenceData } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [session, conf] = await Promise.all([
    getScientificSession(slug).catch(() => null),
    getConferenceData().catch(() => null),
  ]);
  const shortname = conf?.shortname ?? 'CONF';
  if (!session) {
    return buildMetadata({ title: 'Session Not Found', description: '', canonical: `/program/scientific-sessions/${slug}` });
  }
  return buildMetadata({
    title: session.meta_title || `${session.title} | Scientific Sessions | ${shortname}`,
    description: session.meta_descr || session.title,
    canonical: `/program/scientific-sessions/${slug}`,
    schemaCode: conf?.schema_code,
  });
}

export { default } from '../../../sessions-details/page';
