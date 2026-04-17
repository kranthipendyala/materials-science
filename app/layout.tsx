import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ScriptLoader from '@/components/ScriptLoader';
import RouteChangeHandler from '@/components/RouteChangeHandler';
import { getConferenceData, getMenuData, toS3Url, toNavItems } from '@/lib/cms';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Nursing Conferences 2026 | Singapore Nursing Research Conference',
  description:
    'Nursing Conferences 2026 is the largest Nursing conference in the Asia Pacific Region, held March 19-21, 2026 in Singapore.',
  keywords:
    'Nursing Conferences 2026, Nursing Research Conferences, Nursing Congress, Singapore Nursing Conference',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [confData, menuData] = await Promise.all([
    getConferenceData().catch(() => null),
    getMenuData().catch(() => null),
  ]);

  const navItems = menuData?.menu_items
    ? toNavItems(menuData.menu_items, menuData.base_link)
    : null;

  const logoUrl = confData?.web_logo ? toS3Url(confData.web_logo) : '/images/logo-placeholder.svg';
  const footerLogoUrl = confData?.footer_logo ? toS3Url(confData.footer_logo) : '/images/logo-footer-placeholder.svg';
  const faviconUrl = confData?.favicon ? toS3Url(confData.favicon) : '/images/favicon.svg';
  const socialIcons = confData?.social_icons?.filter(s => s.status === 1) ?? [];

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link
          href="https://fonts.googleapis.com/css?family=Open+Sans:300,400,800,700,600%7CMontserrat:400,500,600,700%7CRaleway:100,300,600,700,800"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Merriweather:ital,wght@0,300;0,400;0,700;1,700&family=Work+Sans:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href={faviconUrl} />
        <link href="/css/plugins.css" rel="stylesheet" />
        <link href="/css/style.css" rel="stylesheet" />
        <link href="/css/responsive.css" rel="stylesheet" />
        <link href="/css/custom.css" rel="stylesheet" />
        <script src="/js/jquery.js" />
      </head>
      <body className="no-page-loader">
        <div id="wrapper">
          <Header logoUrl={logoUrl} navItems={navItems} />
          {children}
          <Footer footerLogoUrl={footerLogoUrl} socialIcons={socialIcons} />
        </div>
        <ScriptLoader />
        <RouteChangeHandler />
      </body>
    </html>
  );
}
