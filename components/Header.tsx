'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { NavItem } from '@/lib/cms';
import S3Image from '@/components/S3Image';
import { withBase, BASE_PATH } from '@/lib/basePath';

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
  bannerHtml?: string;
}

export default function Header({ logoUrl, navItems, prefix, title, dateLine, fullTitle, bannerHtml }: HeaderProps) {
  const pathname = usePathname();
  // Treat the basePath-prefixed forms as home too: under a configured basePath,
  // usePathname() strips it on the client but can return the prefixed path during
  // server render. A strict `=== '/'` check would then drop the <h1> server-side
  // (only appearing after hydration) — bad for SEO. Matching both keeps the H1 in
  // the server HTML regardless of which form Next reports.
  const isHome = pathname === '/' || pathname === BASE_PATH || pathname === `${BASE_PATH}/`;
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<number | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  // Close menu + open dropdown on navigation
  useEffect(() => {
    setOpenDropdown(null);
    setMenuOpen(false);
  }, [pathname]);

  // Close dropdown when clicking outside the nav
  useEffect(() => {
    if (openDropdown === null) return;
    function handleClickOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openDropdown]);

  // CMS occasionally emits `/active` as a placeholder for known pages we host
  // locally — map by label so the nav links resolve instead of getting filtered.
  const LABEL_HREF_FIXES: Record<string, string> = {
    'speakers': '/speakers',
    'scientific committee': '/scientific-committee',
    'scientific program': '/program/scientific-program',
  };
  const fixActiveHref = (label: string, href: string): string => {
    if (href !== '/active' && href !== '/active/') return href;
    return LABEL_HREF_FIXES[label.trim().toLowerCase()] ?? href;
  };
  const isBrokenHref = (href: string) => href === '/active' || href === '/active/';
  const items = (navItems ?? [])
    .filter(item => !BUTTON_NAMES.has(item.label))
    .map(item => ({
      ...item,
      href: fixActiveHref(item.label, item.href),
      children: item.children
        ?.map(c => ({ ...c, href: fixActiveHref(c.label, c.href) }))
        .filter(c => !isBrokenHref(c.href)),
    }))
    .filter(item => !isBrokenHref(item.href));

  return (
    <>
      {bannerHtml && (
        <div
          className="container-fluid hybrid-text"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: bannerHtml }}
        />
      )}

      <section className="p-b-0 p-t-0 top-header">
        <div className="container m-b-10">
          <div className="row">
            <div className="col-md-3 col-sm-5 col-xs-12 p-t-20">
              <Link href="/" className="logo-text" title={fullTitle || '10th Edition of International Conference on Materials Science and Engineering'}>
                <S3Image
                  src={logoUrl || "/images/logo-placeholder.svg"}
                  className="img-responsive top-logo"
                  alt={fullTitle || '10th Edition of International Conference on Materials Science and Engineering'}
                  width={270}
                  height={130}
                  fetchPriority="high"
                  decoding="async"
                />
              </Link>
            </div>

            <div className="col-md-4 col-sm-7 col-xs-12 p-t-20 top-text">
              {prefix && <p className="edition-label m-0">{prefix}</p>}
              {title && (isHome ? <h1>{title}</h1> : <p className="top-header-title m-0">{title}</p>)}
              {dateLine && <p className="date-location m-0">{dateLine}</p>}
            </div>

            <div className="col-md-2 col-xs-6 hidden-xs">
              <div style={{ textAlign: 'center', marginTop: '0px' }}>
                <Link href="/cpd-accreditation" title="CPD Accreditation" target="_blank" rel="noopener noreferrer">
                  <img
                    src={withBase("/images/cpd-accredited.png")}
                    alt="CPD-Accredited"
                    style={{ width: '140px', marginTop: '10px' }}
                  />
                </Link>
              </div>
            </div>

            <div className="col-md-3 col-xs-12 p-t-20 hidden-xs hidden-sm">
              <div className="top-add-text-1">
                Village Hotel Changi
                <br />1 Netheravon Rd, Singapore 508502
              </div>
              <div className="top-address-contact">
                <div className="top-content">
                  <i className="fa fa-phone" aria-hidden="true"></i>
                  Phone: +1 (702) 988-2320
                  <br />
                  Whatsapp: +1 (640) 666-9566
                </div>
              </div>
              <div className="top-address-contact">
                <div className="top-content">
                  <a href="mailto:materials@magnusconference.com" title="materials@magnusconference.com" className="external">
                    <i className="fa fa-envelope-o" aria-hidden="true"></i>materials@magnusconference.com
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
              <button
                type="button"
                className="lines-button x"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuOpen}
                aria-controls="primary-navigation"
              >
                <span className="lines"></span>
              </button>
            </div>

            <div id="mainMenu" className={`menu-center ${menuOpen ? 'menu-open' : ''}`}>
              <div className="container">
                <nav id="primary-navigation" ref={navRef}>
                  <ul>
                    {items.map((item) => {
                      if (item.children && item.children.length > 0) {
                        const isActive = item.children.some((c) => c.href === pathname);
                        const isOpen = openDropdown === item.id;
                        return (
                          <li key={item.id} className={`dropdown ${isActive ? 'active' : ''} ${isOpen ? 'hover-active' : ''}`}>
                            <button
                              type="button"
                              title={item.label}
                              className="dropdown-toggle-btn"
                              aria-haspopup="true"
                              aria-expanded={isOpen}
                              onClick={() => setOpenDropdown(isOpen ? null : item.id)}
                            >
                              {item.label}
                              <i className="fa fa-angle-down"></i>
                            </button>
                            <ul className="dropdown-menu">
                              {item.children.map((child) => (
                                <li key={child.id}>
                                  <Link href={child.href} title={child.label} onClick={() => setOpenDropdown(null)}>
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
