import { buildPageJsonLd } from "@/lib/seo";
import { getConferenceData, toS3Url } from "@/lib/cms";

export default async function PageJsonLd({
  pathname,
  title,
  breadcrumbTitle,
  confYear,
  parentBreadcrumb,
  grandparentBreadcrumb,
}: {
  pathname: string;
  title: string;
  breadcrumbTitle?: string;
  confYear?: string;
  parentBreadcrumb?: { name: string; pathname: string };
  grandparentBreadcrumb?: { name: string; pathname: string };
}) {
  const conf = await getConferenceData();
  const ogImage = toS3Url(conf?.schema_code?.og_image || "") || undefined;
  const ogImageAlt = conf?.schema_code?.og_image_alt || undefined;

  const jsonLd = buildPageJsonLd({
    pathname,
    title,
    breadcrumbTitle,
    confYear,
    parentBreadcrumb,
    grandparentBreadcrumb,
    ogImage,
    ogImageAlt,
  });
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLd }}
    />
  );
}
