"use client";

import { useState, useRef, useCallback } from "react";

interface Video {
  id: string;
  title: string;
  date?: string;
}

interface VideoGroup {
  id: string;
  title: string;
  subtitle: string;
  defaultView: "grid" | "scroll";
  videos: Video[];
}

function VideoCard({ video, isPriority }: { video: Video; isPriority: boolean }) {
  const [playing, setPlaying] = useState(false);

  return (
    <article className="video-card">
      <div className="video-container">
        {playing ? (
          <iframe
            src={`https://www.youtube.com/embed/${video.id}?autoplay=1&rel=0`}
            title={video.title}
            loading="lazy"
            allow="autoplay; encrypted-media"
            allowFullScreen
            style={{ width: "100%", height: "100%", border: "none" }}
          />
        ) : (
          <button
            className="video-thumbnail-btn"
            onClick={() => setPlaying(true)}
            aria-label={`Play ${video.title}`}
          >
            <img
              src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
              alt={video.title}
              loading={isPriority ? "eager" : "lazy"}
              className="responsive"
            />
            <div className="play-overlay">
              <div className="newplay-button">
                <svg
                  className="play-icon"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                  width="22"
                  height="22"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
            </div>
          </button>
        )}
      </div>
      <div className="video-info">
        <h3 className="video-title">{video.title}</h3>
        {video.date && <div className="video-date">{video.date}</div>}
      </div>
    </article>
  );
}

export default function VideoGalleryClient({ group }: { group: VideoGroup }) {
  const [viewMode, setViewMode] = useState<"grid" | "scroll">(group.defaultView);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollGroup = useCallback((direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const scrollAmount = 344;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  }, []);

  return (
    <section className="video-group">
      <div className="section-header">
        <div>
          <h2>{group.title}</h2>
          <p>{group.subtitle}</p>
        </div>
        <div className="view-toggle" role="tablist" aria-label="View mode">
          <button
            type="button"
            className={`toggle-btn${viewMode === "grid" ? " active" : ""}`}
            onClick={() => setViewMode("grid")}
            aria-pressed={viewMode === "grid"}
          >
            Grid
          </button>
          <button
            type="button"
            className={`toggle-btn${viewMode === "scroll" ? " active" : ""}`}
            onClick={() => setViewMode("scroll")}
            aria-pressed={viewMode === "scroll"}
          >
            Scroll
          </button>
        </div>
      </div>
      <div className="group-body">
        <div className={`grid-view video-grid${viewMode !== "grid" ? " hidden" : ""}`}>
          {group.videos.map((video, i) => (
            <VideoCard key={`${video.id}-grid-${i}`} video={video} isPriority={i < 4} />
          ))}
        </div>

        <div className={`scroll-view scroll-container${viewMode !== "scroll" ? " hidden" : ""}`}>
          <button
            type="button"
            className="nav-arrow prev"
            onClick={() => scrollGroup("left")}
            aria-label="Scroll previous"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15,18 9,12 15,6" />
            </svg>
          </button>

          <div className="horizontal-scroll" ref={scrollRef}>
            {group.videos.map((video, i) => (
              <VideoCard key={`${video.id}-scroll-${i}`} video={video} isPriority={i < 4} />
            ))}
          </div>

          <button
            type="button"
            className="nav-arrow next"
            onClick={() => scrollGroup("right")}
            aria-label="Scroll next"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="9,18 15,12 9,6" />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
