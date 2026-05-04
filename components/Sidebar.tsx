import Link from 'next/link';
import { getMenuData, toNavItems, getCurrentEditionYear, type NavItem } from '@/lib/cms';

const fallbackNavItems: NavItem[] = [
  { id: 1, href: '/', label: 'Home' },
  { id: 2, href: '/scientific-committee', label: 'Scientific Committee' },
  {
    id: 5, href: '#', label: 'Speakers',
    children: [{ id: 562, href: '/speakers', label: 'NURSING 2026' }],
  },
  {
    id: 3, href: '#', label: 'Program',
    children: [
      { id: 8, href: '/program/scientific-sessions', label: 'Scientific Sessions' },
      { id: 9, href: '/program/scientific-program', label: 'Scientific Program' },
    ],
  },
  {
    id: 10, href: '#', label: 'Information',
    children: [
      { id: 13, href: '/information/venue', label: 'Venue' },
      { id: 12, href: '/information/accommodation', label: 'Accommodation' },
      { id: 11, href: '/information/guidelines', label: 'Guidelines' },
      { id: 16, href: '/information/faq', label: 'FAQ' },
      { id: 15, href: '/information/important-dates', label: 'Important Dates' },
      { id: 17, href: '/information/conference-brochure', label: 'Conference Brochure' },
      { id: 18, href: '/information/welcome-message', label: 'Welcome Message' },
    ],
  },
  {
    id: 14, href: '#', label: 'About',
    children: [
      { id: 20, href: '/about/past-events', label: 'Past Events' },
      { id: 21, href: '/about/about-organizer', label: 'About Organizer' },
      { id: 22, href: '/about/testimonials-reviews', label: 'Testimonials / Reviews' },
    ],
  },
  { id: 6, href: '/contact', label: 'Contact' },
  { id: 4, href: '/submit-abstract', label: 'Submit Abstract' },
  { id: 7, href: '/register', label: 'Register' },
];

export default async function Sidebar() {
  const [menuData, currentYear] = await Promise.all([
    getMenuData().catch(() => null),
    getCurrentEditionYear().catch(() => ''),
  ]);

  const raw = menuData?.menu_items
    ? toNavItems(menuData.menu_items, menuData.base_link)
    : fallbackNavItems;

  // Flatten Speakers dropdown to a single link pointing to current edition
  const items = raw.map((item) =>
    item.label === 'Speakers'
      ? { ...item, href: currentYear ? `/speakers/${currentYear}` : '/speakers', children: undefined }
      : item
  );

  return (
    <div className="col-md-3 hidden-xs hidden-sm sbl">
      <div id="leftMenu" className="menu-left">
        <div className="container-wide p-l-0 p-r-0">
          <nav>
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  {item.children && item.children.length > 0 ? (
                    <>
                      <a title={item.label} style={{ cursor: 'default' }}>{item.label}</a>
                      <ul>
                        {item.children.map((child) => (
                          <li key={child.id}>
                            <Link href={child.href} title={child.label}>
                              {child.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <Link href={item.href} title={item.label}>
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </div>
  );
}
