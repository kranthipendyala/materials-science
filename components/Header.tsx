'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import type { NavItem } from '@/lib/cms';

// These items are always shown as buttons at the end of the nav
const buttonItems = [
  { href: '/submit-abstract', label: 'Submit Abstract', className: 'extra_btn_1' },
  { href: '/register', label: 'Register', className: 'extra_btn_2' },
];

// Menu items to exclude from main nav (they appear as buttons)
const BUTTON_NAMES = new Set(['Submit Abstract', 'Register']);

interface HeaderProps {
  logoUrl?: string;
  navItems?: NavItem[] | null;
  prefix?: string;
  title?: string;
  dateLine?: string;
  fullTitle?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  venueName?: string;
  venueAddress?: string;
}

export default function Header({ logoUrl, navItems, prefix, title, dateLine, fullTitle, email, phone, whatsapp, venueName, venueAddress }: HeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const items = (navItems ?? []).filter(item => !BUTTON_NAMES.has(item.label));

  return (
    <>
      <div className="container-fluid hybrid-text">
        <div>
          <span style={{ color: '#fbbc05' }}>HYBRID EVENT:</span> You can
          participate in person at{' '}
          <span style={{ color: '#fbbc05' }}>Singapore or Virtually</span> from
          your home or work.
        </div>
      </div>

      <section className="p-b-0 p-t-0 top-header">
        <div className="container m-b-10">
          <div className="row">
            <div className="col-md-3 col-sm-5 col-xs-12 p-t-20">
              <Link href="/" className="logo-text" title={fullTitle || ''}>
                <img
                  src={logoUrl || "/images/logo-placeholder.svg"}
                  className="img-responsive top-logo"
                  alt={fullTitle || ''}
                />
              </Link>
            </div>

            <div className="col-md-4 col-sm-7 col-xs-12 p-t-20 top-text">
              {prefix && <h4 className="m-0">{prefix}</h4>}
              {title && <h1>{title}</h1>}
              {dateLine && <h4 className="m-0">{dateLine}</h4>}
            </div>

            <div className="col-md-2 col-xs-6 hidden-xs">
              <div style={{ textAlign: 'center', marginTop: '0px' }}>
                <Link href="/cpd-accreditation" title="CPD Accreditation">
                  <img
                    src="https://magnusconferences.com/materials-science/assets-front/images/CPD-Accredited15.png"
                    alt="CPD-Accredited"
                    style={{ width: '140px', marginTop: '10px' }}
                  />
                </Link>
              </div>
            </div>

            <div className="col-md-3 col-xs-12 p-t-20 hidden-xs hidden-sm">
              {(venueName || venueAddress) && (
                <div className="top-address-contact">
                  <div className="top-content">
                    <div className="pull-left">
                      <i className="fa fa-map-marker" aria-hidden="true"></i>
                    </div>
                    <div className="pull-left">
                      {venueName && <>{venueName}<br /></>}
                      {venueAddress}
                    </div>
                  </div>
                </div>
              )}
              {(phone || whatsapp) && (
                <div className="top-address-contact">
                  <div className="top-content">
                    <div className="pull-left">
                      <i className="fa fa-phone" aria-hidden="true"></i>
                    </div>
                    <div className="pull-left">
                      {phone && <>Phone: {phone}{whatsapp ? ',' : ''}</>}
                      {phone && whatsapp && <br />}
                      {whatsapp && <>Whatsapp: {whatsapp}</>}
                    </div>
                  </div>
                </div>
              )}
              {email && (
                <div className="top-address-contact">
                  <div className="top-content">
                    <a href={`mailto:${email}`} title={email} className="external">
                      <i className="fa fa-envelope-o" aria-hidden="true"></i>{email}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <header id="header">
        <div id="header-wrap">
          <div className="container">
            <div id="mainMenu-trigger">
              <button className="lines-button x" onClick={() => setMenuOpen(!menuOpen)}>
                <span className="lines"></span>
              </button>
            </div>

            <div id="mainMenu" className={`menu-center ${menuOpen ? 'menu-open' : ''}`}>
              <div className="container">
                <nav>
                  <ul>
                    {items.map((item) => {
                      if (item.children && item.children.length > 0) {
                        const isActive = item.children.some((c) => c.href === pathname);
                        return (
                          <li key={item.id} className={`dropdown ${isActive ? 'active' : ''}`}>
                            <a title={item.label} style={{ cursor: 'default' }}>
                              {item.label}
                              <i className="fa fa-angle-down"></i>
                            </a>
                            <ul className="dropdown-menu">
                              {item.children.map((child) => (
                                <li key={child.id}>
                                  <Link href={child.href} title={child.label}>
                                    {child.label}
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </li>
                        );
                      }
                      return (
                        <li key={item.id} className={pathname === item.href ? 'active' : ''}>
                          <Link href={item.href} title={item.label}>
                            {item.label}
                          </Link>
                        </li>
                      );
                    })}
                    {buttonItems.map((btn) => (
                      <li key={btn.href} className={btn.className === 'extra_btn_2' ? 'm-1-0' : ''}>
                        <Link href={btn.href} className={`p-0 ${btn.className}`}>
                          <span>{btn.label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            </div>
          </div>
        </div>
      </header>

    </>
  );
}
