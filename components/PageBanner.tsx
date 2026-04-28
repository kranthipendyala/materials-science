import Link from 'next/link';

interface BreadcrumbItem {
  label: string;
  href?: string;
  small?: boolean;
}

interface PageBannerProps {
  title: string;
  breadcrumbs: BreadcrumbItem[];
  noH1?: boolean;
}

export default function PageBanner({ title, breadcrumbs, noH1 }: PageBannerProps) {
  return (
    <section className="page_title_bg p-t-20 p-b-20">
      <div className="container">
        {!noH1 && (
          <div className="page-title">
            <h2>{title}</h2>
          </div>
        )}
        <ul className="breadcrumb">
          {breadcrumbs.map((item, i) => {
            const isLast = i === breadcrumbs.length - 1;
            return (
              <li
                key={i}
                className={isLast ? 'active' : ''}
                style={item.small ? { fontSize: '0.85em' } : undefined}
              >
                {item.href ? <Link href={item.href}>{item.label}</Link> : item.label}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
