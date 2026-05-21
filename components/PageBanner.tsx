import Link from 'next/link';

interface PageBannerProps {
  title: string;
  breadcrumbs: { label: string; href?: string }[];
}

export default function PageBanner({ title, breadcrumbs }: PageBannerProps) {
  return (
    <section className="page_title_bg p-t-20 p-b-20">
      <div className="container">
        <div className="page-title">
          <h1>{title}</h1>
        </div>
        <ul className="breadcrumb">
          {breadcrumbs.map((item, i) => {
            const isCurrent = i === breadcrumbs.length - 1;
            return (
              <li key={i} className={isCurrent ? 'active' : ''} {...(isCurrent ? { 'aria-current': 'page' } : {})}>
                {item.href && !isCurrent ? <Link href={item.href}>{item.label}</Link> : item.label}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
