"use client";

import { useRef, useState, useEffect, useCallback } from "react";

interface VideoItem {
  id: string;
  title: string;
  duration?: string;
}

interface VideoCarouselProps {
  videos: VideoItem[];
}

export default function VideoCarousel({ videos }: VideoCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const getCardMetrics = useCallback(() => {
    if (!scrollRef.current) return { cardWidth: 360, gap: 24 };
    const card = scrollRef.current.querySelector(".video-card") as HTMLElement | null;
    return { cardWidth: card?.offsetWidth || 360, gap: 24 };
  }, []);

  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const { cardWidth, gap } = getCardMetrics();
    const index = Math.round(scrollRef.current.scrollLeft / (cardWidth + gap));
    setActiveIndex(Math.min(index, videos.length - 1));
  }, [getCardMetrics, videos.length]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    container.addEventListener("scroll", handleScroll);
    return () => container.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  const scrollTo = (direction: "prev" | "next") => {
    if (!scrollRef.current) return;
    const { cardWidth, gap } = getCardMetrics();
    scrollRef.current.scrollBy({
      left: direction === "next" ? cardWidth + gap : -(cardWidth + gap),
      behavior: "smooth",
    });
  };

  const scrollToIndex = (index: number) => {
    if (!scrollRef.current) return;
    const { cardWidth, gap } = getCardMetrics();
    scrollRef.current.scrollTo({
      left: index * (cardWidth + gap),
      behavior: "smooth",
    });
  };

  if (!videos.length) return null;

  return (
    <>
      <div className="gallery-container">
        <button className="nav-arrow prev" onClick={() => scrollTo("prev")} aria-label="Previous">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div className="horizontal-scroll" ref={scrollRef}>
          {videos.map((video, i) => (
            <article className="video-card" key={i} data-yt-id={video.id}>
              <div className="video-container">
                <button
                  className="video-thumbnail-btn"
                  data-video-id={video.id}
                  onClick={() => window.open(`https://www.youtube.com/watch?v=${video.id}`, "_blank")}
                >
                  <img
                    src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
                    alt={video.title}
                    className="video-thumbnail"
                    width={480}
                    height={360}
                    loading="lazy"
                  />
                  <div className="play-overlay">
                    <div className="newplay-button">
                      <svg className="play-icon" viewBox="0 0 24 24" width="18" height="18" fill="white">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                  {video.duration && <span className="duration-badge">{video.duration}</span>}
                </button>
              </div>
              <div className="video-info">
                <h3 className="video-title">{video.title}</h3>
              </div>
            </article>
          ))}
        </div>

        <button className="nav-arrow next" onClick={() => scrollTo("next")} aria-label="Next">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      <div className="scroll-dots">
        {videos.map((_, i) => (
          <span
            key={i}
            className={`scroll-dot${i === activeIndex ? " active" : ""}`}
            onClick={() => scrollToIndex(i)}
          />
        ))}
      </div>
    </>
  );
}
