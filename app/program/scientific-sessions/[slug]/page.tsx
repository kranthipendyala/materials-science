import type { Metadata } from 'next';
import { getScientificSessions, getConferenceData } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [data, conf] = await Promise.all([
    getScientificSessions().catch(() => null),
    getConferenceData().catch(() => null),
  ]);
  const shortname = data?.conference_shortname ?? 'CONF';
  const session = data?.sessions?.find((s) => s.page_url === slug && (s.status === 1 || s.keyword_page === 1));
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
