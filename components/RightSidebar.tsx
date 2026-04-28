import Link from 'next/link';
import { getMenuData, toNavItems, getCurrentEditionYear } from '@/lib/cms';

export default async function RightSidebar() {
  const [menuData, currentYear] = await Promise.all([
    getMenuData().catch(() => null),
    getCurrentEditionYear().catch(() => ''),
  ]);

  const raw = menuData?.menu_items
    ? toNavItems(menuData.menu_items, menuData.base_link)
    : [];

  const items = raw.map((item) =>
    item.label === 'Speakers'
      ? { ...item, href: currentYear ? `/speakers/${currentYear}` : '/speakers', children: undefined }
      : item
  );

  return (
    <div className="col-md-4 col-xs-12 hidden-xs hidden-sm">
      <div className="yearwise_text_box">
        <div className="quickLinks">
          <h4> Quick Links </h4>
          <ul>
            <li><Link href="/information/conference-brochure" title="Conference Brochure">Conference Brochure</Link></li>
            <li><Link href="/submit-abstract" title="Submit Abstract">Submit Abstract</Link></li>
            <li><Link href={currentYear ? `/speakers/${currentYear}` : '/speakers'} title="Our Speakers">Our Speakers</Link></li>
            <li><Link href="/information/venue" title="Venue Details">Venue Details</Link></li>
          </ul>
        </div>
      </div>
      <div className="aside-past">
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
                          <Link href={child.href} title={child.label}>{child.label}</Link>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <Link href={item.href} title={item.label}>{item.label}</Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
