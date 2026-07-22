import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getCmsSpeakers, getPastEvents, toSpeakerPhoto, extractYouTubeId, toSlug } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';
import { withBase } from '@/lib/basePath';

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    pageUrl: 'testimonials-reviews',
    canonical: '/about/testimonials-reviews',
    fallbackTitle: 'Testimonials / Reviews',
    fallbackDescription: 'Read testimonials and reviews from past International Conference on Materials Science and Engineering attendees.',
  });
}

export default async function TestimonialsReviewsPage() {
  const [speakersData, pastEvents] = await Promise.all([
    getCmsSpeakers({ view: 'list' }),
    getPastEvents(),
  ]);

  // Testimonials (API only)
  const testimonials = (speakersData?.speakers ?? [])
    .filter((s) => s.testimonial && s.testimonial.trim() !== '')
    .map((s) => ({
      name: s.name,
      institution: [s.affiliation, s.country].filter(Boolean).join(', '),
      slug: toSlug(s.name),
      quote: s.testimonial,
      photo: toSpeakerPhoto(s.photo),
    }));

  // Videos (API only) aggregated from all past events
  const videos = (pastEvents ?? [])
    .filter((pe) => pe.status === 1)
    .flatMap((pe) => (pe.videos ?? []).filter((v) => v.status === 1 && v.home_display === 1))
    .map((v) => ({ id: extractYouTubeId(v.video_id), title: v.title }));

  return (
    <>
      <PageBanner
        title="Testimonials / Reviews"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Testimonials / Reviews' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="row">
            <Sidebar />
            <div className="col-md-9">

              <div className="row">
                {videos.length > 0 && (
                <div className="col-md-6 p-10">
                  <div>
                    {videos.map((video, index) => (
                      <div className="video-box m-0" key={index}>
                        {/* The conference owner's YouTube channel has
                            "Allow embedding" disabled on these videos,
                            so the iframe renders "Video unavailable —
                            playback on other websites has been disabled
                            by the video owner". Render a thumbnail that
                            opens the video on YouTube instead. The fix
                            on YouTube's side is: Studio -> Content ->
                            edit each video -> Show more -> Allow
                            embedding -> Save. */}
                        <a
                          href={`https://www.youtube.com/watch?v=${video.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Watch "${video.title}" on YouTube`}
                          aria-label={`Watch "${video.title}" on YouTube`}
                          style={{
                            position: 'relative',
                            display: 'block',
                            width: '100%',
                            paddingTop: '56.25%',
                            background: '#000',
                            overflow: 'hidden',
                          }}
                        >
                          <img
                            src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
                            alt={video.title}
                            loading="lazy"
                            decoding="async"
                            style={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              display: 'block',
                            }}
                          />
                          <span
                            aria-hidden="true"
                            style={{
                              position: 'absolute',
                              top: '50%',
                              left: '50%',
                              transform: 'translate(-50%, -50%)',
                              width: 68,
                              height: 48,
                              background: 'rgba(33,33,33,0.7)',
                              borderRadius: 10,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#fff',
                              fontSize: 22,
                              pointerEvents: 'none',
                            }}
                          >
                            <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true">
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          </span>
                        </a>
                        <div className="video__info">
                          <div className="video__title">
                            {video.title}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                )}

                {testimonials.length > 0 && (
                <div className={videos.length > 0 ? 'col-md-6 p-10' : 'col-md-12 p-10'}>
                  <div className="testimonial">
                    {testimonials.map((testimonial, index) => {
                      const plain = (testimonial.quote || '')
                        .replace(/<[^>]*>/g, '')
                        .replace(/&nbsp;/g, ' ')
                        .replace(/&amp;/g, '&')
                        .replace(/&rsquo;/g, '\u2019')
                        .replace(/&lsquo;/g, '\u2018')
                        .replace(/&ldquo;/g, '\u201C')
                        .replace(/&rdquo;/g, '\u201D')
                        .replace(/&quot;/g, '"')
                        .trim();
                      return (
                        <div className="testimonial-item p-10 m-b-10" key={index}>
                          <img src={testimonial.photo} alt={`Testimonial - ${testimonial.name}`} title={testimonial.name} />
                          <p style={{ textAlign: 'justify' }}>{plain}</p>
                          <span><a href={withBase(`/speaker/${testimonial.slug}`)}><strong>{testimonial.name}</strong></a></span>
                          <span>{testimonial.institution}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                )}
              </div>

            </div>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/about/testimonials-reviews" title="Testimonials / Reviews" breadcrumbTitle="Testimonials / Reviews" />
    </>
  );
}
