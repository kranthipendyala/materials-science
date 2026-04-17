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
}

export default function Header({ logoUrl, navItems }: HeaderProps) {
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
        <div className="container m-b-20 p-0">
          <div className="row">
            <div className="col-md-4 col-sm-5 col-xs-12 p-t-20">
              <Link href="/" className="logo-text" title="6th Edition of Singapore Nursing Research Conference">
                <img
                  src={logoUrl || "/images/logo-placeholder.svg"}
                  className="img-responsive top-logo"
                  alt="6th Edition of Singapore Nursing Research Conference"
                />
              </Link>
            </div>

            <div className="col-md-4 col-sm-7 col-xs-12 p-t-20 top-text">
              <h4 className="m-0">6th Edition of</h4>
              <h1>Singapore Nursing Research Conference</h1>
              <h4 className="m-0">March 19-21, 2026 | Singapore</h4>
            </div>

            <div className="col-md-4 col-xs-12 p-t-30 p-l-20 hidden-xs">
              <div className="top-add-text-1">
                <i className="fa fa-map-marker" aria-hidden="true" style={{ marginRight: 6 }}></i>
                Village Hotel Changi
                <br />1 Netheravon Rd, Singapore 508502
              </div>
              <div className="top-address-contact">
                <div className="top-content">
                  <div className="pull-left">
                    <i className="fa fa-phone" aria-hidden="true"></i>
                  </div>
                  <div className="pull-left">
                    Phone: +1 (702) 988-2320,
                    <br />
                    Whatsapp: +1 (434) 264-7183
                  </div>
                </div>
              </div>
              <div className="top-address-contact">
                <div className="top-content">
                  <a href="mailto:nursing-research@magnusconference.com" className="external">
                    <i className="fa fa-envelope-o" aria-hidden="true"></i>
                    nursing-research@magnusconference.com
                  </a>
                </div>
              </div>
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
                            <a href="#" title={item.label}>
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
