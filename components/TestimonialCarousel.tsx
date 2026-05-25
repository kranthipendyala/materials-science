"use client";

import { useEffect, useRef } from "react";
import { withBase } from "@/lib/basePath";

interface TestimonialItem {
  name: string;
  institution?: string;
  country?: string;
  slug?: string;
  photo: string;
  quote: string;
}

interface TestimonialCarouselProps {
  testimonials: TestimonialItem[];
}

export default function TestimonialCarousel({ testimonials }: TestimonialCarouselProps) {
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const $ = (window as any).jQuery;
      if (!$ || !carouselRef.current) return;

      const $el = $(carouselRef.current);

      if ($el.hasClass("owl-carousel") && $el.data("owl.carousel")) {
        $el.trigger("destroy.owl.carousel");
        $el.removeClass("owl-carousel owl-loaded carousel-loaded");
        $el.find(".owl-stage-outer").children().unwrap();
        $el.find(".owl-nav, .owl-dots").remove();
      }

      const navIcons = [
        '<i class="fa fa-angle-left"></i>',
        '<i class="fa fa-angle-right"></i>',
      ];

      $el.owlCarousel({
        nav: true,
        dots: true,
        navText: navIcons,
        autoplay: true,
        autoplayTimeout: 5000,
        autoplayHoverPause: true,
        autoHeight: false,
        loop: false,
        margin: 20,
        smartSpeed: 1300,
        video: false,
        onInitialize: function () {
          $el.addClass("carousel-loaded owl-carousel");
        },
        responsive: {
          0: { items: 1 },
          480: { items: 1 },
          768: { items: 2 },
          992: { items: 3 },
          1200: { items: 3 },
        },
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [testimonials]);

  return (
    <div
      ref={carouselRef}
      className="carousel arrows-visibile"
      data-items="3"
      data-items-sm="2"
      data-items-xs="1"
      data-arrows="true"
      data-dots="true"
      data-margin="20"
      data-autoplay="true"
      data-autoplay-timeout="5000"
    >
      {testimonials.map((t, i) => {
        const plain = (t.quote || "")
          .replace(/<[^>]*>/g, "")
          .replace(/&nbsp;/g, " ")
          .replace(/&rsquo;/g, "\u2019")
          .replace(/&ldquo;/g, "\u201C")
          .replace(/&rdquo;/g, "\u201D")
          .trim();
        return (
          <div key={i} style={{ height: "100%" }}>
            <div className="testimonial" style={{ height: "100%" }}>
              <div className="testimonial-item p-10">
                <img
                  src={t.photo}
                  alt={t.name}
                  title={t.name}
                  width={80}
                  height={80}
                  style={{ width: "80px", height: "80px", borderRadius: "50%", objectFit: "cover", margin: "0 auto 10px" }}
                />
                <p style={{ textAlign: "justify" }}>{plain}</p>
                {t.slug ? (
                  <a href={withBase(`/speaker/${t.slug}`)} title={t.name}><strong style={{ color: "#42328f" }}>{t.name}</strong></a>
                ) : (
                  <span><strong style={{ color: "#42328f" }}>{t.name}</strong></span>
                )}
                <span style={{ color: "#222" }}>
                  {[t.institution, t.country].filter(Boolean).join(", ")}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
