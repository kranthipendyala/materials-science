import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import { getConferenceData } from "@/lib/cms";
import { site } from "@/content/site";
import { buildMetadata } from "@/lib/seo";
import { withBase } from "@/lib/basePath";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: "404 - Page Not Found",
    description: "The page you are looking for could not be found.",
    canonical: "/404",
    robots: "noindex, follow",
  });
}

export default async function NotFound() {
  const conf = await getConferenceData().catch(() => null);
  const fullname = conf?.fullname ?? site.conferenceTitle;

  return (
    <>
      <PageBanner
        title="Page Not Found"
        breadcrumbs={[{ label: "Home", href: withBase("/") }, { label: "404" }]}
      />

      <section className="p-0">
        <div className="container p-t-40 p-b-40">
          <div className="row">
            <div className="col-md-12 text-center">
              <h2
                style={{
                  fontSize: "22px",
                  color: "#333",
                  marginBottom: "10px",
                  fontWeight: 600,
                }}
              >
                {fullname}
              </h2>

              <div
                style={{
                  fontSize: "120px",
                  fontWeight: 700,
                  color: "#42328f",
                  margin: "0",
                  lineHeight: 1,
                }}
              >
                404
              </div>

              <p style={{ fontSize: "18px", color: "#666", margin: "20px 0 8px" }}>
                We couldn&apos;t find the page you were looking for.
              </p>
              <p style={{ fontSize: "14px", color: "#999", margin: "0 0 30px" }}>
                The link may be broken, or the page may have been moved or removed.
              </p>

              {/* withBase on every link — raw <a> does NOT get the /materials-science
                  basePath, so a bare "/" would land on the cPanel domain root. */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: "15px",
                  flexWrap: "wrap",
                }}
              >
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
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
