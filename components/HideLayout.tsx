"use client";

import { useEffect } from "react";

export default function HideLayout() {
  useEffect(() => {
    document.body.classList.add("is-404-page");
    return () => {
      document.body.classList.remove("is-404-page");
    };
  }, []);

  return (
    <style>{`
      body.is-404-page #wrapper > header,
      body.is-404-page #wrapper > footer,
      body.is-404-page #wrapper > .container-fluid.hybrid-text,
      body.is-404-page #wrapper > section.top-header,
      body.is-404-page #wrapper > .flash-bar,
      body.is-404-page .icon-bar,
      body.is-404-page #goToTop { display: none !important; }
      body.is-404-page #wrapper {
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        min-height: 100vh !important;
        text-align: center !important;
      }
    `}</style>
  );
}
