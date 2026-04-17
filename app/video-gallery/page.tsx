import type { Metadata } from 'next';
import Link from 'next/link';
import PageBanner from '@/components/PageBanner';
import { getPastEvents, extractYouTubeId } from '@/lib/cms';
import { PLACEHOLDER } from '@/lib/dummy-data';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'video-gallery',
    canonical: '/video-gallery',
    fallbackTitle: 'Video Gallery',
    fallbackDescription: 'Watch videos from past Nursing Research Conferences — keynotes, highlights, and reviews.',
  });
}

const fallbackVideos = [
  { id: '4-rvi49hklA', title: 'Nursing Conference 2025 | Singapore - Highlights' },
  { id: '4-rvi49hklA', title: 'Nursing Conference 2025 | Singapore - Keynote Sessions' },
  { id: '4-rvi49hklA', title: 'Nursing Conference 2025 | Singapore - Panel Discussion' },
  { id: '4-rvi49hklA', title: 'Nursing Conference 2025 | Singapore - Closing Ceremony' },
  { id: '4-rvi49hklA', title: 'Nursing Conference 2024 | Singapore - Highlights' },
  { id: '4-rvi49hklA', title: 'Nursing Conference 2024 | Singapore - Keynote Sessions' },
  { id: '4-rvi49hklA', title: 'Nursing Conference 2023 | Singapore - Highlights' },
  { id: '4-rvi49hklA', title: 'Nursing Conference 2023 | Singapore - Keynote Sessions' },
];

export default async function VideoGalleryPage() {
  const pastEvents = await getPastEvents();

  const cmsVideos = pastEvents && pastEvents.length > 0
    ? pastEvents.flatMap((event) =>
        (event.videos ?? []).map((video) => {
          const id = extractYouTubeId(video.video_id);
          return {
            id,
            title: video.title,
            thumbnail: `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
          };
        })
      )
    : null;

  const hasVideos = cmsVideos && cmsVideos.length > 0;

  return (
    <>
      <PageBanner
        title="Video Gallery"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Video Gallery' },
        ]}
      />

      <section className="p-t-20 p-b-20">
        <div className="container">
          <div className="row">
            <div className="col-md-12">
              <div className="heading m-b-20">
                <h2 className="text-b-color text-center">Conference Video Gallery</h2>
              </div>
            </div>
          </div>

          <div className="row">
            {hasVideos
              ? cmsVideos.map((video, index) => (
                  <div className="col-md-3 col-sm-6 col-xs-12 m-b-30" key={index}>
                    <div className="video-box">
                      <a className="video-thumbnail" href={`https://www.youtube.com/watch?v=${video.id}`} title={video.title} target="_blank" rel="noopener noreferrer">
                        <img src={video.thumbnail} title={video.title} alt={video.title} className="img-responsive" />
                        <i className="fa fa-play-circle-o"></i>
                      </a>
                      <div className="video__title">
                        {video.title}
                      </div>
                    </div>
                  </div>
                ))
              : fallbackVideos.map((video, index) => (
                  <div className="col-md-3 col-sm-6 col-xs-12 m-b-30" key={index}>
                    <div className="video-box">
                      <a className="video-thumbnail" href="#" title={video.title}>
                        <img src={PLACEHOLDER.video} title={video.title} alt={video.title} className="img-responsive" />
                        <i className="fa fa-play-circle-o"></i>
                      </a>
                      <div className="video__title">
                        {video.title}
                      </div>
                    </div>
                  </div>
                ))}
          </div>
        </div>
      </section>
    </>
  );
}
