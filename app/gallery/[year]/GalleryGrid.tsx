"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface Photo {
  id: number;
  title: string;
  alt: string;
  city: string;
  country: string;
  image: string;
}

const PER_PAGE = 24;

export default function GalleryGrid({ photos }: { photos: Photo[] }) {
  const [page, setPage] = useState(1);
  const totalPages = Math.ceil(photos.length / PER_PAGE);
  const visible = photos.slice(0, page * PER_PAGE);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(() => {
    setPage((p) => (p < totalPages ? p + 1 : p));
  }, [totalPages]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadMore(); },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore]);

  return (
    <>
      <div className="photo-grid" id="photoGrid">
        {visible.map((photo, index) => (
          <button className="photo-card" key={photo.id} data-index={index}>
            <div className="photo-container">
              <picture>
                <img
                  src={photo.image}
                  alt={photo.alt}
                  className="photo-image"
                  width={640}
                  height={180}
                  loading={index < 12 ? "eager" : "lazy"}
                />
              </picture>
              <div className="photo-overlay"></div>
              <div className="photo-caption">
                <p>
                  {photo.title} &ndash; {photo.city}, {photo.country}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {page < totalPages && (
        <div ref={sentinelRef} style={{ textAlign: "center", padding: "30px 0", color: "#888", fontSize: "0.875rem" }}>
          Loading more photos...
        </div>
      )}

      {totalPages > 1 && (
        <p style={{ textAlign: "center", color: "#888", fontSize: "0.875rem", marginBottom: "20px" }}>
          Showing {visible.length} of {photos.length} photos
        </p>
      )}
    </>
  );
}
