import { getConferenceData } from "@/lib/cms";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  const conf = await getConferenceData().catch(() => null);
  return buildMetadata({
    title: "Access Verification",
    description: "Verify your identity to access the conference website.",
    canonical: "/login-access",
    robots: "noindex, nofollow",
    schemaCode: conf?.schema_code,
  });
}

export default function LoginAccessLayout({ children }: { children: React.ReactNode }) {
  return children;
}
