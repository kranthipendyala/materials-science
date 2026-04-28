interface FlashLink {
  link_id: number;
  title: string;
  sub_title?: string;
  page_url?: string;
  slink?: string;
  target?: string;
  status: number;
}

export default function FlashBar({ flashLinks }: { flashLinks: FlashLink[] }) {
  if (!flashLinks || flashLinks.length === 0) return null;

  return (
    <div className="flash-bar">
      <div className="container-fluid text-center">
        <div className="row">
          <div className="mobile_notification">
            <ul>
              {flashLinks.map((link) => {
                const href = link.slink || link.page_url || '#';
                const isAbsolute = /^https?:\/\//i.test(href);
                const openInNewTab = link.target === '_blank' || isAbsolute;
                return (
                  <li key={link.link_id}>
                    <a
                      href={href}
                      title={link.title}
                      {...(openInNewTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      {link.sub_title || link.title}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
