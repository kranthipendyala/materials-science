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
  // Number of distinct scroll positions, which is NOT videos.length: three
  // cards that already fit on screen scroll nowhere, so there is one position
  // (and no arrows/dots) rather than three that do nothing.
  const [pageCount, setPageCount] = useState(1);

  // Measure the card width and flex gap off the DOM. They change per
  // breakpoint (300px/20px desktop, 260px/20px under 768px), so hardcoded
  // values make every step overshoot and the dots drift out of sync.
  const getStep = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return 1;
    const card = container.querySelector(".video-card") as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
    return (card?.offsetWidth ?? 0) + gap || 1;
  }, []);

  const measure = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const maxScroll = container.scrollWidth - container.clientWidth;
    // 1px of slack absorbs sub-pixel layout rounding.
    setPageCount(
      maxScroll <= 1 ? 1 : Math.min(videos.length, Math.ceil(maxScroll / getStep()) + 1)
    );
  }, [getStep, videos.length]);

  const handleScroll = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const maxScroll = container.scrollWidth - container.clientWidth;
    // The final stretch of the track is a partial step, so rounding by step
    // never reaches the last dot — pin it once we're at the end.
    if (maxScroll - container.scrollLeft <= 1) {
      setActiveIndex(pageCount - 1);
      return;
    }
    setActiveIndex(Math.min(Math.round(container.scrollLeft / getStep()), pageCount - 1));
  }, [getStep, pageCount]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    measure();
    handleScroll();
    container.addEventListener("scroll", handleScroll, { passive: true });
    // Card width and overflow both change on resize/breakpoint.
    const observer = new ResizeObserver(() => {
      measure();
      handleScroll();
    });
    observer.observe(container);
    return () => {
      container.removeEventListener("scroll", handleScroll);
      observer.disconnect();
    };
  }, [measure, handleScroll]);

  const scrollTo = (direction: "prev" | "next") => {
    if (!scrollRef.current) return;
    const step = getStep();
    scrollRef.current.scrollBy({
      left: direction === "next" ? step : -step,
      behavior: "smooth",
    });
  };

  const scrollToIndex = (index: number) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({
      left: index * getStep(),
      behavior: "smooth",
    });
  };

  if (!videos.length) return null;

  const scrollable = pageCount > 1;
  // At desktop the three 360px cards fit the container uncropped, so nothing
  // overflows and the arrows/dots would hide. We keep them on screen anyway
  // whenever there is more than one video: the section is meant to read as a
  // carousel even at the width where everything happens to fit. They are inert
  // there (a click has nothing to scroll) and become live as soon as the row
  // does overflow - a narrower viewport, or a fourth video.
  const showChrome = videos.length > 1;
  const dotCount = scrollable ? pageCount : Math.min(2, videos.length);

  return (
    <>
      <div className="gallery-container">
        {showChrome && (
          <button className="nav-arrow prev" onClick={() => scrollTo("prev")} aria-label="Previous">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        )}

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

        {showChrome && (
          <button className="nav-arrow next" onClick={() => scrollTo("next")} aria-label="Next">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        )}
      </div>

      {showChrome && (
        <div className="scroll-dots">
          {Array.from({ length: dotCount }, (_, i) => (
            <span
              key={i}
              className={`scroll-dot${i === activeIndex ? " active" : ""}`}
              onClick={() => scrollToIndex(i)}
            />
          ))}
        </div>
      )}
    </>
  );
}
