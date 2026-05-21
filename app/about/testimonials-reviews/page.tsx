import type { Metadata } from 'next';
import PageJsonLd from '@/components/PageJsonLd';
import PageBanner from '@/components/PageBanner';
import Sidebar from '@/components/Sidebar';
import { getCmsSpeakers, getPastEvents, toSpeakerPhoto, extractYouTubeId, toSlug } from '@/lib/cms';
import { buildPageMetadata } from '@/lib/seo';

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
    getCmsSpeakers(),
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
    .flatMap((pe) => (pe.videos ?? []).filter((v) => v.home_display === 1))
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
                        <div className="fluid-width-video-wrapper" style={{ paddingTop: '56.25%' }}>
                          <iframe
                            src={`https://www.youtube-nocookie.com/embed/${video.id}?rel=0`}
                            title={video.title}
                            loading="lazy"
                            allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allowFullScreen
                          ></iframe>
                        </div>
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
                          <span><a href={`/speaker/${testimonial.slug}`}><strong>{testimonial.name}</strong></a></span>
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
