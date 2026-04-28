import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import PageJsonLd from "@/components/PageJsonLd";
import PayPalCaptureClient from "@/components/PayPalCaptureClient";
import { buildMetadata } from "@/lib/seo";
import { site } from "@/content/site";
import { getConferenceData } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData();
  const confName = conf?.shortname || site.siteName;
  return buildMetadata({
    title: `Processing Payment | ${confName}`,
    description: "Processing your PayPal payment",
    canonical: "/register/payment/paypal-return",
    schemaCode: conf?.schema_code,
  });
}

export default async function PayPalReturnPage() {
  return (
    <>
      <PageBanner
        title="Processing Payment"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Registration", href: "/register" },
          { label: "Processing Payment" },
        ]}
      />
      <section className="p-t-20 p-b-40 m-t_70">
        <div className="container p-20">
          <PayPalCaptureClient />
        </div>
      </section>
      <PageJsonLd pathname="/register/payment/paypal-return" title="Processing Payment" breadcrumbTitle="Processing Payment" parentBreadcrumb={{ name: 'Registration', pathname: '/register' }} />
    </>
  );
}
