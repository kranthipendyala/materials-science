import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import { getPastEvents, extractYouTubeId } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';
import VideoGalleryClient from './VideoGalleryClient';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'video-gallery',
    canonical: '/video-gallery',
    fallbackTitle: 'Video Gallery',
    fallbackDescription: 'Watch videos from past International Conference on Materials Science and Engineerings — keynotes, highlights, and reviews.',
  });
}

export default async function VideoGalleryPage() {
  const events = await getPastEvents();

  const activeEvents = (events ?? [])
    .filter((e) => e.status === 1)
    .sort((a, b) => (b.conf_year ?? '').localeCompare(a.conf_year ?? ''));

  const videoGroups = activeEvents
    .map((e) => ({ event: e, videos: (e.videos ?? []).filter((v) => v.status === 1) }))
    .filter(({ videos }) => videos.length > 0)
    .map(({ event: e, videos }, i) => ({
      id: String(e.conference_id),
      title: e.conference_short_name,
      subtitle: `${e.prefix_title ?? ''} ${e.main_title ?? ''}`.trim(),
      defaultView: (i === 0 ? 'scroll' : 'grid') as 'grid' | 'scroll',
      videos: videos.map((v) => ({
        id: extractYouTubeId(v.video_id),
        title: v.title,
        date: e.start_dt,
      })),
    }));

  return (
    <>
      <PageBanner
        title="Video Gallery"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Video Gallery' },
        ]}
      />

      <section className="video-gallery-wrap">
        <div className="container">
          {videoGroups.length > 0 ? (
            videoGroups.map((group) => (
              <VideoGalleryClient key={group.id} group={group} />
            ))
          ) : (
            <div className="video-gallery-empty">No videos available yet.</div>
          )}
        </div>
      </section>

      <PageJsonLd pathname="/video-gallery" title="Video Gallery" breadcrumbTitle="Videos Gallery" />
    </>
  );
}
