import Link from 'next/link';
import { getMenuData, getInformationPages, getConferenceData, toNavItems, rewriteNavItems } from '@/lib/cms';
import LiveChat from './LiveChat';
import GoToTopButton from './GoToTopButton';
import S3Image from './S3Image';
import { withBase } from '@/lib/basePath';

interface SocialIcon {
  icon_id: number;
  title: string;
  icon: string;
  page_url: string;
  slink: string;
  status: number;
  footer_active: number;
  sidebar_active: number;
  priority: number;
}

export default async function Footer({ footerLogoUrl, socialIcons, liveChatEmbed }: { footerLogoUrl?: string; socialIcons?: SocialIcon[]; liveChatEmbed?: string }) {
  const fa5to4: Record<string, string> = { "fa-blog": "fa-rss" };
  const fa4 = (cls: string) =>
    (cls || "").replace(/\b(fab|fas|far)\b/g, "fa").replace(/fa-[\w-]+/g, (m) => fa5to4[m] || m);

  const XIcon = () => (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      width="1em"
      height="1em"
      fill="currentColor"
      style={{ display: 'inline-block', verticalAlign: 'middle' }}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
  const renderIcon = (s: SocialIcon) =>
    s.page_url === 'twitter' ? <XIcon /> : <i className={fa4(s.icon)}></i>;

  const allIcons = (socialIcons ?? [])
    .filter((s) => s.status === 1)
    .sort((a, b) => a.priority - b.priority);
  const footerOrder = ["facebook", "twitter", "blog", "wordpress", "youtube"];
  const footerSocials = allIcons
    .filter((s) => s.footer_active === 1 && s.page_url !== "whatsapp" && s.page_url !== "livechat")
    .sort((a, b) => {
      const ai = footerOrder.indexOf(a.page_url);
      const bi = footerOrder.indexOf(b.page_url);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
  const sidebarOrder = ["facebook", "twitter", "youtube"];
  const sidebarSocials = allIcons
    .filter((s) => s.sidebar_active === 1 && !["whatsapp", "livechat", "blog", "wordpress"].includes(s.page_url))
    .sort((a, b) => {
      const ai = sidebarOrder.indexOf(a.page_url);
      const bi = sidebarOrder.indexOf(b.page_url);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });
  const whatsappIcon = allIcons.find((s) => s.page_url === "whatsapp");
  const liveChatCode = liveChatEmbed?.trim();

  const [menuData, infoPages, confData] = await Promise.all([
    getMenuData().catch(() => null),
    getInformationPages().catch(() => null),
    getConferenceData().catch(() => null),
  ]);
  // url_link is an absolute CMS URL. The fallback is used in a raw <a>, which
  // Next does not prefix, so it needs the basePath or it lands on the site root.
  const canonicalUrl = confData?.url_link || withBase('/');
  const latestYear = confData?.conferences?.find(c => c.is_latest)?.conf_year;
  const footerItems = menuData?.footer_items
    ? rewriteNavItems(toNavItems(menuData.footer_items, menuData.base_link), latestYear)
    : [];
  const termsPage = infoPages?.terms_conditions;
  const privacyPage = infoPages?.privacy_policy;

  return (
    <>
      <footer id="footer" className="footer-dark text-center">
        <div className="footer-content p-b-0 p-t-30">
          <div className="container">
            <div className="row m-b-10">
              <div className="col-md-3 col-sm-6 col-xs-12 organizer">
                <div className="clearfix widget-contact-us org-sec">
                  <h4 style={{ color: '#FFF', marginBottom: '5px' }}>Organizer</h4>
                  <div className="footer-organizer-sec">
                    <p className="org-name" style={{ marginBottom: 14 }}>
                      <a
                        href="https://www.magnusgroup.org/"
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Magnus Group LLC"
                        style={{ display: 'inline-block', background: '#FFF', borderRadius: 6, padding: '8px 12px', lineHeight: 0 }}
                      >
                        <img
                          src={withBase("/images/magnus-group-logo.png")}
                          alt="Magnus Group LLC"
                          width={170}
                          height={64}
                          loading="lazy"
                          decoding="async"
                        />
                      </a>
                    </p>
                    <div className="org-call">
                      <strong>Phone:</strong> +1 (702) 988-2320
                    </div>
                    <div className="org-call">
                      <strong>Whatsapp:</strong> +1 (640) 666-9566
                    </div>
                  </div>
                </div>
              </div>

              <div className="col-md-6 col-xs-12 hidden-xs hidden-sm">
                <div className="footer-nav center font-weight-600">
                  <ul>
                    {footerItems.map((item) => (
                      <li key={item.id}>
                        <Link href={item.href} title={item.label}>{item.label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="text-left">
                  <h4 style={{ color: '#FFF' }} className="m-b-5">Mail Us At</h4>
                  <ul className="list-icon">
                    <li className="m-l-0 m-b-0">
                      <b>For Enquiry:</b>{' '}
                      <a href="mailto:materials@magnusconferences.org">
                        materials@magnusconferences.org
                      </a>
                    </li>
                    <li className="m-l-0 m-b-0">
                      <b>General Queries:</b>{' '}
                      <a href="mailto:materials@magnusconference.com">
                        materials@magnusconference.com
                      </a>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="col-md-3 col-xs-12 follw-us">
                <div className="f-logo">
                  <Link href="/" title="Home">
                    <S3Image src={footerLogoUrl || "/images/logo-footer-placeholder.svg"} alt="Conference Logo" width={170} height={80} loading="lazy" decoding="async" />
                  </Link>
                </div>

                <div className="m-t-20">
                  <h4 style={{ color: '#FFF' }} className="m-b-5">Follow Us</h4>
                  <div className="social-icons social-icons-border center">
                    <ul>
                      {footerSocials.map((s) => (
                        <li key={s.icon_id} className={`social-${s.page_url}`}>
                          <a href={s.slink || '#'} title={s.title} target="_blank" rel="noopener noreferrer">
                            {renderIcon(s)}
                            <span className="sr-only">{s.title}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="copyright-text m-b-20" style={{ borderTop: '1px #FFF solid' }}>
              <div className="row p-t-20">
                <div className="col-md-8 col-sm-7 col-xs-12">
                  <p className="footer-small-text">
                    Copyright 2026-27 <a href="https://magnusconferences.com/" target="_blank" rel="noopener noreferrer">Magnus Group LLC</a>.&nbsp;&nbsp;
                    {termsPage && (
                      <>
                        <Link href={`/${termsPage.page_url}`} title={termsPage.page_name.trim()}>{termsPage.page_name.trim()}</Link>
                        {' | '}
                      </>
                    )}
                    {privacyPage && (
                      <Link href={`/${privacyPage.page_url}`} title={privacyPage.page_name.trim()}>{privacyPage.page_name.trim()}</Link>
                    )}
                  </p>
                </div>
                <div className="col-md-4 col-sm-5 col-xs-12 footer-seal">
                  <a href={canonicalUrl} className="qr_code">
                    <img src={withBase("/images/qr-code.png")} alt="QR Code" width={40} height={40} loading="lazy" decoding="async" />
                  </a>
                  <a href={canonicalUrl}>
                    <img src={withBase("/images/seal_image.png")} alt="Trusted Commerce" width={70} height={35} loading="lazy" decoding="async" />
                  </a>
                  <a href={canonicalUrl}>
                    <img src={withBase("/images/ssl-new.png")} alt="SSL Secure Connection" width={78} height={35} loading="lazy" decoding="async" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>

      <div className="icon-bar">
        {sidebarSocials.map((s) => (
          <a key={s.icon_id} href={s.slink || '#'} className={s.page_url} title={s.title} target="_blank" rel="noopener noreferrer">
            {renderIcon(s)}
            <span className="sr-only">{s.title}</span>
          </a>
        ))}
      </div>

      <GoToTopButton />

      {whatsappIcon?.slink && (
        <div className="watsapp-box">
          <a href={whatsappIcon.slink} title="WhatsApp" target="_blank" rel="noopener noreferrer" className="watsapp">
            <img src={withBase("/images/whatsapp.png")} alt="WhatsApp" width={50} height={50} loading="lazy" decoding="async" />
            <span className="sr-only">WhatsApp</span>
          </a>
        </div>
      )}

      {liveChatCode && <LiveChat embedCode={liveChatCode} />}
    </>
  );
}
