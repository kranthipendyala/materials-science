"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import S3Image from "@/components/S3Image";

interface AlbumItem {
  year: string;
  title: string;
  image: string;
  href?: string;
  location?: string;
  photoCount?: number;
}

interface PhotoGalleryProps {
  albums: AlbumItem[];
}

export default function PhotoGallery({ albums }: PhotoGalleryProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  // Number of distinct scroll positions, which is NOT albums.length: albums
  // that already fit on screen scroll nowhere, so there is one position (and
  // no arrows/dots) rather than several that do nothing.
  const [pageCount, setPageCount] = useState(1);

  // Measure the card width and flex gap off the DOM. Both change per breakpoint
  // (380px desktop / 320px mobile, and a rem-based gap), so hardcoded values
  // make every step overshoot and the dots drift out of sync.
  const getStep = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return 1;
    const card = container.querySelector(".album-card") as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
    return (card?.offsetWidth ?? 0) + gap || 1;
  }, []);

  const measure = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const maxScroll = container.scrollWidth - container.clientWidth;
    // 1px of slack absorbs sub-pixel layout rounding.
    setPageCount(
      maxScroll <= 1 ? 1 : Math.min(albums.length, Math.ceil(maxScroll / getStep()) + 1)
    );
  }, [getStep, albums.length]);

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

  const scrollDir = (direction: "prev" | "next") => {
    if (!scrollRef.current) return;
    const step = getStep();
    scrollRef.current.scrollBy({
      left: direction === "next" ? step : -step,
      behavior: "smooth",
    });
  };

  const scrollToIndex = (index: number) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({ left: index * getStep(), behavior: "smooth" });
  };

  if (!albums.length) return null;

  const scrollable = pageCount > 1;

  return (
    <>
      <div className="gallery-container">
        {scrollable && (
          <button className="nav-arrow prev" onClick={() => scrollDir("prev")} aria-label="Previous">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        )}

        <div className="gallery-scroll" ref={scrollRef}>
          {albums.map((album, i) => (
            <a key={i} className="album-card" href={album.href || "#"}>
              <div className="album-image-container">
                <S3Image
                  src={album.image}
                  alt={`Photo gallery from ${album.title}`}
                  className="album-image"
                  width={640}
                  height={180}
                  loading={i < 3 ? "eager" : "lazy"}
                  decoding="async"
                />
                <div className="album-overlay"></div>
                <div className="album-year">{album.year}</div>
                <div className="album-info">
                  <h3 className="album-title">{album.title}</h3>
                  {album.location && <p className="album-location">{album.location}</p>}
                </div>
              </div>
            </a>
          ))}
        </div>

        {scrollable && (
          <button className="nav-arrow next" onClick={() => scrollDir("next")} aria-label="Next">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        )}
      </div>

      {scrollable && (
        <div className="scroll-dots">
          {Array.from({ length: pageCount }, (_, i) => (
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
