"use client";

import { useEffect, useRef } from "react";
import S3Image from "@/components/S3Image";

interface Item {
  name: string;
  institution?: string;
  country?: string;
  quote: string;
  photo: string;
}

export default function TestimonialSlider({ items }: { items: Item[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;
    const init = () => {
      if (cancelled) return;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const w = window as any;
      const $ = w.jQuery;
      if (!$ || !$.fn?.owlCarousel || !ref.current) {
        if (attempts++ < 40) setTimeout(init, 150);
        return;
      }
      const $el = $(ref.current);
      if ($el.hasClass("owl-loaded") && $el.data("owl.carousel")) {
        $el.trigger("destroy.owl.carousel");
        $el.removeClass("owl-carousel owl-loaded carousel-loaded");
        $el.find(".owl-stage-outer").children().unwrap();
        $el.find(".owl-nav, .owl-dots").remove();
      }
      $el.owlCarousel({
        items: 1,
        nav: true,
        dots: true,
        navText: ['<i class="fa fa-angle-left"></i>', '<i class="fa fa-angle-right"></i>'],
        autoplay: true,
        autoplayTimeout: 3500,
        autoplayHoverPause: true,
        loop: false,
        margin: 20,
        smartSpeed: 1000,
      });
      $el.addClass("carousel-loaded owl-carousel");
    };
    const first = setTimeout(init, 300);
    return () => { cancelled = true; clearTimeout(first); };
  }, [items]);

  return (
    <div ref={ref} className="carousel arrows-visibile" data-items="1" data-autoplay="true" data-dots="true">
      {items.map((item, i) => {
        const plain = (item.quote || "")
          .replace(/<[^>]*>/g, "")
          .replace(/&nbsp;/g, " ")
          .replace(/&amp;/g, "&")
          .replace(/&rsquo;/g, "\u2019")
          .replace(/&lsquo;/g, "\u2018")
          .replace(/&ldquo;/g, "\u201C")
          .replace(/&rdquo;/g, "\u201D")
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .trim();
        return (
          <div key={i} className="testimonial-item" style={{ display: "flex", gap: 30, alignItems: "flex-start", width: "100%", padding: "20px 40px" }}>
            <S3Image src={item.photo} alt={`Testimonial - ${item.name}`} title={item.name} width={160} height={160} loading="lazy" decoding="async" style={{ width: 160, height: 160, flexShrink: 0, borderRadius: "50%", objectFit: "cover", float: "none", margin: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ textAlign: "justify", margin: 0, marginBottom: 10 }}>{plain}</p>
              <span style={{ color: "#42328f", display: "block", fontWeight: 600 }}>{item.name}</span>
              <span style={{ color: "#222", display: "block" }}>
                {(() => {
                  const inst = (item.institution || "").trim();
                  const ctry = (item.country || "").trim();
                  const same = inst && ctry && inst.toLowerCase() === ctry.toLowerCase();
                  return [inst, same ? "" : ctry].filter(Boolean).join(", ");
                })()}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
