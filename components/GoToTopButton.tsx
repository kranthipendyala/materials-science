"use client";

export default function GoToTopButton() {
  return (
    <button
      id="goToTop"
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      <i className="fa fa-angle-up top-icon"></i>
      <i className="fa fa-angle-up"></i>
    </button>
  );
}
