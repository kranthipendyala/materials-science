import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ScriptLoader from '@/components/ScriptLoader';
import RouteChangeHandler from '@/components/RouteChangeHandler';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import { getConferenceData, getMenuData, toS3Url, toNavItems } from '@/lib/cms';
import contactDetailsFallback from '@/data/contact_details.json';
import { site } from '@/content/site';
import type { Metadata, Viewport } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData().catch(() => null);
  const sc = conf?.schema_code;
  const ogImage = toS3Url(sc?.og_image || conf?.meta_banner || site.seo.ogImage || '') || undefined;
  const imageWidth = sc?.og_image_width || 1200;
  const imageHeight = sc?.og_image_height || 628;
  const siteName = sc?.og_site_name || (conf ? `${conf.shortname} | ${conf.fullname}` : site.seo.ogSiteName);
  const twitterHandle = sc?.twitter_site_name || site.seo.twitterHandle || undefined;
  const twitterCard = (sc?.twitter_card || 'summary_large_image') as 'summary_large_image' | 'summary';
  const ogLocale = sc?.og_locale || 'en_US';
  const ogType = (sc?.og_type || 'website') as 'website' | 'article';
  const author = sc?.author || undefined;
  const ogImageAlt = sc?.og_image_alt || undefined;

  return {
    title: conf?.fullname ?? site.seo.title,
    description: site.seo.description,
    keywords: site.seo.keywords,
    robots: 'max-image-preview:large',
    ...(author ? { authors: [{ name: author }] } : {}),
    openGraph: {
      locale: ogLocale,
      siteName,
      type: ogType,
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                secureUrl: ogImage,
                width: imageWidth,
                height: imageHeight,
                ...(ogImageAlt ? { alt: ogImageAlt } : {}),
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: twitterCard,
      ...(twitterHandle ? { site: twitterHandle, creator: twitterHandle } : {}),
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const conf = await getConferenceData().catch(() => null);
  const themeColor = conf?.schema_code?.theme_color || undefined;
  return {
    ...(themeColor ? { themeColor } : {}),
  };
}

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
  const gtagId = confData?.schema_code?.g_tag_manager;

  const latest = confData?.conferences?.find(c => c.is_latest);
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  function formatDateRange(startStr?: string, endStr?: string): string {
    if (!startStr || !endStr) return '';
    const [dS, mS, yS] = startStr.split('-').map(Number);
    const [dE, mE, yE] = endStr.split('-').map(Number);
    if (!dS || !mS || !yS) return '';
    const monthStart = MONTHS[mS - 1];
    const monthEnd = MONTHS[mE - 1];
    if (mS === mE && yS === yE) return `${monthStart} ${dS}-${dE}, ${yS}`;
    if (yS === yE) return `${monthStart} ${dS}-${monthEnd} ${dE}, ${yS}`;
    return `${monthStart} ${dS}, ${yS} - ${monthEnd} ${dE}, ${yE}`;
  }
  const headerPrefix = latest?.prefix_title?.trim() || latest?.edition_label?.trim() || '';
  const headerTitle = latest?.main_title?.trim() || confData?.fullname?.trim() || '';
  const headerDateRange = formatDateRange(latest?.start_dt, latest?.end_dt);
  const headerCity = latest?.city_name?.trim() || '';
  const headerDateLine = [headerDateRange, headerCity].filter(Boolean).join(' | ');
  const headerFullTitle = [headerPrefix, headerTitle].filter(Boolean).join(' ');
  const headerContactEmail =
    confData?.contact_information?.general_queries?.email ||
    contactDetailsFallback.general_queries.email;
  const headerContactPhone = confData?.contact_phone || '';
  const headerWhatsapp = confData?.whatsapp_number || '';
  const headerEventMode = latest?.event_mode || '';
  const headerEventCity = latest?.city_name || '';
  const headerVenue = latest?.venue;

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
        <link href="/css/videos_gallery.css" rel="stylesheet" />
        <script src="/js/jquery.js" />
      </head>
      <body className="no-page-loader" suppressHydrationWarning>
        <div id="wrapper">
          <Header
            logoUrl={logoUrl}
            navItems={navItems}
            prefix={headerPrefix}
            title={headerTitle}
            dateLine={headerDateLine}
            fullTitle={headerFullTitle}
            contactEmail={headerContactEmail}
            contactPhone={headerContactPhone}
            whatsappNumber={headerWhatsapp}
            eventMode={headerEventMode}
            eventCity={headerEventCity}
            venue={headerVenue}
          />
          {children}
          <Footer footerLogoUrl={footerLogoUrl} socialIcons={socialIcons} />
        </div>
        <ScriptLoader />
        <RouteChangeHandler />
        {gtagId && <GoogleAnalytics gtagId={gtagId} />}
      </body>
    </html>
  );
}
