"use client";

import Script from "next/script";

export default function LiveChat({ hccid }: { hccid: string }) {
  return (
    <Script
      id="livechat-widget"
      strategy="lazyOnload"
      dangerouslySetInnerHTML={{
        __html: `(function(){var hccid=${JSON.stringify(hccid)};var nt=document.createElement("script");nt.async=true;nt.src="https://mylivechat.com/chatinline.aspx?hccid="+hccid;var ct=document.getElementsByTagName("script")[0];ct.parentNode.insertBefore(nt,ct);})();`,
      }}
    />
  );
}
