import type { Metadata } from "next";
import PageBanner from "@/components/PageBanner";
import PaymentSuccessClient from "@/components/PaymentSuccessClient";
import { buildMetadata } from "@/lib/seo";
import { site } from "@/content/site";
import { getConferenceData } from "@/lib/cms";

// Stripe success page — verifies the session_id against Stripe; must not be
// cached because the same URL with a re-used session_id should re-verify.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData();
  const confName = conf?.shortname || site.siteName;
  return buildMetadata({
    title: `Payment Successful | ${confName}`,
    description: "Your payment has been processed successfully",
    canonical: "/register/payment/success",
    schemaCode: conf?.schema_code,
  });
}

export default async function PaymentSuccessPage() {
  return (
    <>
      <PageBanner
        title="Payment Confirmation"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Registration", href: "/register" },
          { label: "Payment Confirmation" },
        ]}
      />
      <section className="p-t-20 p-b-40 m-t_70">
        <div className="container p-20">
          <PaymentSuccessClient />
        </div>
      </section>
    </>
  );
}
