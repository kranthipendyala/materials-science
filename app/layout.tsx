import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ScriptLoader from '@/components/ScriptLoader';
import RouteChangeHandler from '@/components/RouteChangeHandler';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import { getConferenceData, getMenuData, toS3Url, toNavItems, rewriteNavItems } from '@/lib/cms';
import { CANONICAL_ORG_ID, SITE_URL } from '@/lib/seo';
import { withBase } from '@/lib/basePath';
import { site } from '@/content/site';
import type { Metadata, Viewport } from 'next';

// Pages depend on CMS data that's allowed to be 60-seconds-stale. Setting
// the root segment to ISR (revalidate) lets Vercel serve cached HTML from
// the edge with ~50ms TTFB instead of running the SSR pipeline + ~5 CMS
// fetches per request (previously 1-3s TTFB on cold runs). Individual
// payment-callback / API routes still opt back into force-dynamic locally
// where stale data would break the flow.
export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData().catch(() => null);
  const sc = conf?.schema_code;
  const ogImage = toS3Url(sc?.og_image || conf?.meta_banner || site.seo.ogImage || '') || undefined;
  const ogImageType = ogImage
    ? ogImage.toLowerCase().endsWith('.png')
      ? 'image/png'
      : ogImage.toLowerCase().endsWith('.webp')
        ? 'image/webp'
        : ogImage.toLowerCase().endsWith('.gif')
          ? 'image/gif'
          : 'image/jpeg'
    : undefined;
  const imageWidth = sc?.og_image_width || 1200;
  const imageHeight = sc?.og_image_height || 628;
  const siteName = sc?.og_site_name || (conf ? `${conf.shortname} | ${conf.fullname}` : site.seo.ogSiteName);
  const twitterHandle = sc?.twitter_site_name || site.seo.twitterHandle || undefined;
  const twitterCard = (sc?.twitter_card || 'summary_large_image') as 'summary_large_image' | 'summary';
  // Default to en_SG since the conference is held in Singapore; en_US/en_GB
  // listed as alternates for global English audiences. CMS override still wins.
  const ogLocale = sc?.og_locale || 'en_SG';
  const ogLocaleAlternates = ['en_US', 'en_GB'].filter((l) => l !== ogLocale);
  const ogType = (sc?.og_type || 'website') as 'website' | 'article';
  const author = sc?.author || undefined;
  const ogImageAlt = sc?.og_image_alt || undefined;
  const canonicalUrl = SITE_URL; // hardcoded magnusconferences.com/materials-science — never CMS/env/host-derived

  return {
    title: conf?.fullname ?? site.seo.title,
    description: site.seo.description,
    keywords: site.seo.keywords,
    robots: 'index, follow, max-image-preview:large',
    ...(author ? { authors: [{ name: author }] } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      locale: ogLocale,
      ...(ogLocaleAlternates.length > 0 ? { alternateLocale: ogLocaleAlternates } : {}),
      siteName,
      type: ogType,
      url: canonicalUrl,
      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                secureUrl: ogImage,
                width: imageWidth,
                height: imageHeight,
                type: ogImageType,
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
    other: {
      'twitter:url': canonicalUrl,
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
    ? rewriteNavItems(
        toNavItems(menuData.menu_items, menuData.base_link),
        confData?.conferences?.find(c => c.is_latest)?.conf_year,
      )
    : null;

  const logoUrl = confData?.web_logo ? toS3Url(confData.web_logo) : '/images/logo-placeholder.svg';
  const footerLogoUrl = confData?.footer_logo ? toS3Url(confData.footer_logo) : '/images/logo-footer-placeholder.svg';
  // Mirrors the public-health layout pattern (JSX <link rel="icon"> tags) but
  // pins to local files only — the CMS-supplied favicon for this conference
  // is an S3 URL flagged by SEO audit #30 (third-party fetch failure risk).
  const faviconUrl = withBase('/images/favicon.svg');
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

  const orgSameAs = (confData?.social_icons ?? [])
    .filter((s) => s.status === 1 && s.slink && /^https?:\/\//i.test(s.slink))
    .map((s) => s.slink);
  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': CANONICAL_ORG_ID,
    name: 'Magnus Group',
    legalName: 'Magnus Group LLC',
    alternateName: ['Magnus Conferences', 'MG'],
    url: 'https://magnusconferences.com/',
    telephone: '+1-702-988-2320',
    email: 'materials@magnusconferences.org',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '150 South Wacker Drive #2400',
      addressLocality: 'Chicago',
      addressRegion: 'IL',
      postalCode: '60606',
      addressCountry: 'US',
    },
    ...(orgSameAs.length > 0 ? { sameAs: orgSameAs } : {}),
  };

  return (
    <html lang="en">
      <body className="no-page-loader">
        <noscript>
          <div style={{ padding: '20px', textAlign: 'center', background: '#fff3cd', color: '#856404', fontSize: 14 }}>
            This website requires JavaScript to function. Please enable JavaScript in your browser settings.
            <br />
            <strong>{headerFullTitle || 'ICMSE 2027'}</strong>
            {headerDateLine ? ` — ${headerDateLine}` : ''}
            <br />
            For information, email: <a href="mailto:materials@magnusconferences.org">materials@magnusconferences.org</a>
          </div>
        </noscript>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css?family=Open+Sans:300,400,800,700,600%7CMontserrat:400,500,600,700%7CRaleway:100,300,600,700,800"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Merriweather:ital,wght@0,300;0,400;0,700;1,700&family=Work+Sans:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href={faviconUrl} />
        <link rel="apple-touch-icon" href={faviconUrl} />
        <link rel="manifest" href={withBase('/manifest.json')} />
        <link rel="sitemap" type="application/xml" href={withBase('/sitemap.xml')} />
        <link href={withBase('/css/plugins.css')} rel="stylesheet" />
        <link href={withBase('/css/style.css')} rel="stylesheet" />
        <link href={withBase('/css/responsive.css')} rel="stylesheet" />
        <link href={withBase('/css/custom.css')} rel="stylesheet" />
        <link href={withBase('/css/videos_gallery.css')} rel="stylesheet" />
        <script src={withBase('/js/jquery.js')} defer />
        <script src="https://cdn.jsdelivr.net/npm/jquery-validation@1.20.0/dist/jquery.validate.min.js" defer />
        <div id="wrapper">
          <Header
            logoUrl={logoUrl}
            navItems={navItems}
            prefix={headerPrefix}
            title={headerTitle}
            dateLine={headerDateLine}
            fullTitle={headerFullTitle}
            bannerHtml={confData?.homepage_banner_short_description}
          />
          {children}
          <Footer footerLogoUrl={footerLogoUrl} socialIcons={socialIcons} liveChatEmbed={confData?.live_chat?.embed_code} />
        </div>
        <ScriptLoader />
        <RouteChangeHandler />
        {gtagId && <GoogleAnalytics gtagId={gtagId} />}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </body>
    </html>
  );
}
