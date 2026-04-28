import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import PageJsonLd from "@/components/PageJsonLd";
import PaymentClient from "@/components/PaymentClient";
import { buildMetadata } from "@/lib/seo";
import { site } from "@/content/site";
import { getConferenceData } from "@/lib/cms";

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData();
  const confName = conf?.shortname || site.siteName;
  return buildMetadata({
    title: `Registration Payment | ${confName}`,
    description: "Complete your registration payment",
    canonical: "/register/payment",
    schemaCode: conf?.schema_code,
  });
}

export default async function PaymentPage() {
  return (
    <>
      <PageBanner
        title="Registration/ Payment"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Registration", href: "/register" },
          { label: "Payment" },
        ]}
      />
      <section className="p-t-20 p-b-40 m-t_70">
        <div className="container p-20">
          <PaymentClient />
        </div>
      </section>
      <PageJsonLd pathname="/register/payment" title="Registration Payment" breadcrumbTitle="Payment" parentBreadcrumb={{ name: 'Registration', pathname: '/register' }} />
    </>
  );
}
