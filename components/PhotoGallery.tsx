"use client";

import { useRef, useState, useEffect, useCallback } from "react";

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

  const getMetrics = useCallback(() => {
    if (!scrollRef.current) return { cardWidth: 380, gap: 24 };
    const card = scrollRef.current.querySelector(".album-card") as HTMLElement | null;
    return { cardWidth: card?.clientWidth || 380, gap: 24 };
  }, []);

  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const { cardWidth, gap } = getMetrics();
    const index = Math.round(scrollRef.current.scrollLeft / (cardWidth + gap));
    setActiveIndex(Math.min(index, albums.length - 1));
  }, [getMetrics, albums.length]);

  useEffect(() => {
    const c = scrollRef.current;
    if (!c) return;
    c.addEventListener("scroll", handleScroll);
    return () => c.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  const scrollDir = (direction: "prev" | "next") => {
    if (!scrollRef.current) return;
    const { cardWidth, gap } = getMetrics();
    scrollRef.current.scrollBy({
      left: direction === "next" ? cardWidth + gap : -(cardWidth + gap),
      behavior: "smooth",
    });
  };

  const scrollToIndex = (index: number) => {
    if (!scrollRef.current) return;
    const { cardWidth, gap } = getMetrics();
    scrollRef.current.scrollTo({ left: index * (cardWidth + gap), behavior: "smooth" });
  };

  if (!albums.length) return null;

  return (
    <>
      <div className="gallery-container">
        <button className="nav-arrow prev" onClick={() => scrollDir("prev")} aria-label="Previous">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div className="gallery-scroll" ref={scrollRef}>
          {albums.map((album, i) => (
            <a key={i} className="album-card" href={album.href || "#"}>
              <div className="album-image-container">
                <img
                  src={album.image}
                  alt={album.title}
                  className="album-image img-responsive"
                  loading={i < 3 ? "eager" : "lazy"}
                />
                <div className="album-overlay"></div>
                <div className="album-year">{album.year}</div>
                <div className="album-info">
                  <h3 className="album-title">{album.title}</h3>
                  {album.location && <p className="album-location">{album.location}</p>}
                  {typeof album.photoCount === "number" && (
                    <div className="album-stats">{album.photoCount} photos</div>
                  )}
                </div>
              </div>
            </a>
          ))}
        </div>

        <button className="nav-arrow next" onClick={() => scrollDir("next")} aria-label="Next">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      <div className="scroll-dots">
        {albums.map((_, i) => (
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
