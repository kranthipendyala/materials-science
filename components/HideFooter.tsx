"use client";

import { useEffect } from "react";

/**
 * Hides the global <footer id="footer"> by adding a body class on mount.
 * Used on pages (e.g. /register) where we want a minimal layout without
 * the marketing footer cluttering the page. Mirrors the HideLayout
 * pattern used for the 404 page.
 */
export default function HideFooter() {
  useEffect(() => {
    document.body.classList.add("is-no-footer");
    return () => {
      document.body.classList.remove("is-no-footer");
    };
  }, []);

  return (
    <style>{`
      body.is-no-footer #footer { display: none !important; }
    `}</style>
  );
}
