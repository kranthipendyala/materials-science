import { buildMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return buildMetadata({
    title: "Access Verification",
    description: "Verify your identity to access the conference website.",
    canonical: "/login-access",
    robots: "noindex, nofollow",
  });
}

export default function LoginAccessLayout({ children }: { children: React.ReactNode }) {
  return children;
}
