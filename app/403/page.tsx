import { getConferenceData } from "@/lib/cms";
import { site } from "@/content/site";
import { buildMetadata } from "@/lib/seo";
import PageJsonLd from "@/components/PageJsonLd";

export async function generateMetadata() {
  const conf = await getConferenceData().catch(() => null);
  return buildMetadata({
    title: "403 - Access Denied",
    description: "You do not have permission to access this page.",
    canonical: "/403",
    robots: "noindex, nofollow",
    schemaCode: conf?.schema_code,
  });
}

const hideLayoutCSS = `
  #wrapper > header,
  #wrapper > footer,
  #wrapper > .container-fluid.hybrid-text,
  #wrapper > section.top-header,
  #wrapper > .flash-bar,
  .icon-bar,
  #goToTop { display: none !important; }
  #wrapper {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    justify-content: center !important;
    min-height: 100vh !important;
    text-align: center !important;
  }
`;

export default async function ForbiddenPage() {
  const conf = await getConferenceData().catch(() => null);
  const fullname = conf?.fullname ?? site.conferenceTitle;

  return (
    <>
      {/* Injected at SSR — no JS needed, no flash */}
      <style dangerouslySetInnerHTML={{ __html: hideLayoutCSS }} />

      <section style={{ textAlign: "center", padding: "60px 20px" }}>
        <h2
          style={{
            fontSize: "22px",
            color: "#333",
            marginBottom: "20px",
            fontWeight: 600,
          }}
        >
          {fullname}
        </h2>

        <h1
          style={{
            fontSize: "120px",
            fontWeight: 700,
            color: "#42328f",
            margin: "0",
            lineHeight: 1,
          }}
        >
          403
        </h1>

        <p
          style={{
            fontSize: "18px",
            color: "#666",
            margin: "20px 0 8px",
          }}
        >
          Access Denied
        </p>
        <p
          style={{
            fontSize: "14px",
            color: "#999",
            margin: "0",
          }}
        >
          You do not have permission to access this page.
        </p>
      </section>
      <PageJsonLd pathname="/403" title="403 - Access Denied" breadcrumbTitle="Access Denied" />
    </>
  );
}
