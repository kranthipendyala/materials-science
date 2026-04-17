import Link from 'next/link';
import { getMenuData, toNavItems } from '@/lib/cms';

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

export default async function Footer({ footerLogoUrl, socialIcons }: { footerLogoUrl?: string; socialIcons?: SocialIcon[] }) {
  const fa5to4: Record<string, string> = { "fa-blog": "fa-rss" };
  const fa4 = (cls: string) =>
    (cls || "").replace(/\b(fab|fas|far)\b/g, "fa").replace(/fa-[\w-]+/g, (m) => fa5to4[m] || m);

  const allIcons = (socialIcons ?? [])
    .filter((s) => s.status === 1)
    .sort((a, b) => a.priority - b.priority);
  const footerSocials = allIcons.filter((s) => s.footer_active === 1 && s.page_url !== "whatsapp" && s.page_url !== "livechat");
  const sidebarOrder = ["facebook", "twitter", "youtube"];
  const sidebarSocials = allIcons
    .filter((s) => s.sidebar_active === 1 && !["whatsapp", "livechat", "blog", "wordpress"].includes(s.page_url))
    .sort((a, b) => {
      const ai = sidebarOrder.indexOf(a.page_url);
      const bi = sidebarOrder.indexOf(b.page_url);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });

  const menuData = await getMenuData().catch(() => null);
  const footerItems = menuData?.footer_items
    ? toNavItems(menuData.footer_items, menuData.base_link)
    : [];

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
                    <h5>
                      <a href="#" target="_blank" rel="noopener noreferrer">Magnus Group LLC</a>
                    </h5>
                    <div className="org-add">
                      150 South Wacker Drive #2400
                      <br />
                      Chicago, IL 60606, USA
                    </div>
                    <div className="org-call">
                      <strong>Phone:</strong> +1 (702) 988-2320
                    </div>
                    <div className="org-call">
                      <strong>Whatsapp:</strong> +1 (434) 264-7183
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
                      <a href="mailto:nursing-research@magnusconferences.org">
                        nursing-research@magnusconferences.org
                      </a>
                    </li>
                    <li className="m-l-0 m-b-0">
                      <b>General Queries:</b>{' '}
                      <a href="mailto:nursing-research@magnusconference.com">
                        nursing-research@magnusconference.com
                      </a>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="col-md-3 col-xs-12 follw-us">
                <div className="f-logo">
                  <a href="#">
                    <img src={footerLogoUrl || "/images/logo-footer-placeholder.svg"} alt="Conference Logo" />
                  </a>
                </div>

                <div className="m-t-20">
                  <h4 style={{ color: '#FFF' }} className="m-b-5">Follow Us</h4>
                  <div className="social-icons social-icons-border center">
                    <ul>
                      {footerSocials.map((s) => (
                        <li key={s.icon_id} className={`social-${s.page_url}`}>
                          <a href={s.slink || '#'} title={s.title} target="_blank" rel="noopener noreferrer">
                            <i className={fa4(s.icon)}></i>
                            <span className="sr-only">{s.title}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="copyright-text text-center m-b-20" style={{ borderTop: '1px #FFF solid' }}>
              <p className="footer-small-text text-center">
                Copyright 2025-26 <a href="#">Magnus Group</a>.&nbsp;&nbsp;
                <a href="#" title="Terms and Conditions">Terms and Conditions</a> |{' '}
                <a href="#" title="Privacy Policy">Privacy Policy</a>
              </p>
            </div>
          </div>
        </div>
      </footer>

      <div className="icon-bar">
        {sidebarSocials.map((s) => (
          <a key={s.icon_id} href={s.slink || '#'} className={s.page_url} title={s.title} target="_blank" rel="noopener noreferrer">
            <i className={fa4(s.icon)}></i>
            <span className="sr-only">{s.title}</span>
          </a>
        ))}
      </div>

      <a id="goToTop"><i className="fa fa-angle-up top-icon"></i><i className="fa fa-angle-up"></i></a>
    </>
  );
}
