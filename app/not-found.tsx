import type { Metadata } from "next";
import { getConferenceData } from "@/lib/cms";
import { site } from "@/content/site";
import HideLayout from "@/components/HideLayout";
import { withBase } from "@/lib/basePath";

// 404 pages must not be indexed (they have no canonical content). Overrides the
// root layout's `index, follow`. `follow` so crawlers still traverse the links out.
export const metadata: Metadata = {
  title: "404 — Page Not Found",
  robots: { index: false, follow: true },
};

export default async function NotFound() {
  const conf = await getConferenceData().catch(() => null);
  const fullname = conf?.fullname ?? site.conferenceTitle;

  return (
    <>
      <HideLayout />

      <section style={{ textAlign: "center", padding: "60px 20px" }}>
        <h2 style={{ fontSize: "22px", color: "#333", marginBottom: "20px", fontWeight: 600 }}>
          {fullname}
        </h2>
        <h1 style={{ fontSize: "120px", fontWeight: 700, color: "#42328f", margin: "0", lineHeight: 1 }}>
          404
        </h1>
        <p style={{ fontSize: "18px", color: "#666", margin: "20px 0 30px" }}>
          We couldn&apos;t find that page.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: "15px", flexWrap: "wrap" }}>
          {/* withBase on every link — raw <a> does NOT get the /materials-science
              basePath, so a bare "/" would land on the cPanel domain root. */}
          <a href={withBase("/")} className="btn btn-dark-theme">
            Home
          </a>
          <a href={withBase("/register")} className="btn btn-dark-theme">
            Register
          </a>
          <a href={withBase("/contact")} className="btn btn-dark-theme">
            Contact Us
          </a>
        </div>
      </section>
    </>
  );
}
