'use client';

import Script from 'next/script';

export default function ScriptLoader() {
  return (
    <>
      <Script src="/js/plugins.js" strategy="afterInteractive" />
      <Script src="/js/functions.js" strategy="afterInteractive" />
    </>
  );
}
