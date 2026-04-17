"use client";

import { useState, useEffect, useCallback } from "react";

interface Photo {
  src: string;
  alt: string;
  caption: string;
}

export default function GalleryLightbox({ photos }: { photos: Photo[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [showInfo, setShowInfo] = useState(true);

  const openLightbox = useCallback((index: number) => {
    setCurrentIndex(index);
    setIsOpen(true);
    setZoom(1);
    document.body.style.overflow = "hidden";
  }, []);

  const closeLightbox = useCallback(() => {
    setIsOpen(false);
    setZoom(1);
    document.body.style.overflow = "";
  }, []);

  const navigate = useCallback(
    (direction: "prev" | "next") => {
      if (direction === "prev") {
        setCurrentIndex((prev) => (prev - 1 + photos.length) % photos.length);
      } else {
        setCurrentIndex((prev) => (prev + 1) % photos.length);
      }
      setZoom(1);
    },
    [photos.length]
  );

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "Escape":
          closeLightbox();
          break;
        case "ArrowLeft":
          navigate("prev");
          break;
        case "ArrowRight":
          navigate("next");
          break;
        case "i":
        case "I":
          setShowInfo((prev) => !prev);
          break;
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeLightbox, navigate]);

  // Attach click listeners to photo-card buttons
  useEffect(() => {
    const handleClick = (e: Event) => {
      const btn = (e.target as HTMLElement).closest(".photo-card") as HTMLElement | null;
      if (!btn) return;
      const index = btn.dataset.index;
      if (index !== undefined) {
        openLightbox(parseInt(index, 10));
      }
    };
    document.getElementById("photoGrid")?.addEventListener("click", handleClick);
    return () => {
      document.getElementById("photoGrid")?.removeEventListener("click", handleClick);
    };
  }, [openLightbox]);

  if (!isOpen) return null;

  const photo = photos[currentIndex];
  const progress = ((currentIndex + 1) / photos.length) * 100;

  return (
    <div
      className="lightbox active"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeLightbox();
      }}
    >
      {/* Controls */}
      <div className="lightbox-controls">
        <div className="control-group">
          <button
            className="control-btn"
            onClick={() => setShowInfo((prev) => !prev)}
            aria-label="Toggle info"
          >
            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </button>
        </div>
        <div className="control-group">
          <div className="control-panel">
            <button className="control-btn" onClick={() => setZoom((z) => Math.max(z - 0.25, 0.5))} aria-label="Zoom out">
              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
                <line x1="8" y1="11" x2="14" y2="11" />
              </svg>
            </button>
            <span className="zoom-display">{Math.round(zoom * 100)}%</span>
            <button className="control-btn" onClick={() => setZoom((z) => Math.min(z + 0.25, 3))} aria-label="Zoom in">
              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
                <line x1="11" y1="8" x2="11" y2="14" />
                <line x1="8" y1="11" x2="14" y2="11" />
              </svg>
            </button>
          </div>
          <button className="control-btn" onClick={closeLightbox} aria-label="Close lightbox">
            <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Navigation */}
      <button className="nav-btn prev" onClick={() => navigate("prev")} aria-label="Previous image">
        <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <polyline points="15,18 9,12 15,6" />
        </svg>
      </button>
      <button className="nav-btn next" onClick={() => navigate("next")} aria-label="Next image">
        <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <polyline points="9,18 15,12 9,6" />
        </svg>
      </button>

      {/* Image */}
      <div className="lightbox-image-container">
        <img
          className="lightbox-image"
          src={photo.src}
          alt={photo.alt}
          width={1280}
          height={720}
          style={{ transform: `scale(${zoom})` }}
        />
      </div>

      {/* Info Panel */}
      {showInfo && (
        <div className="lightbox-info">
          <div className="info-panel">
            <div className="info-content">
              <div className="info-text">
                <h3 className="info-caption">{photo.caption}</h3>
                <p className="info-alt">{photo.alt}</p>
              </div>
              <div className="info-meta">
                <p className="info-counter">
                  {currentIndex + 1} of {photos.length}
                </p>
              </div>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
