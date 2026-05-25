'use client';

import Script from 'next/script';
import { withBase } from '@/lib/basePath';

export default function ScriptLoader() {
  return (
    <>
      <Script src={withBase('/js/plugins.js')} strategy="afterInteractive" />
      <Script src={withBase('/js/functions.js')} strategy="afterInteractive" />
    </>
  );
}
