import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Canonical host — derived from NEXT_PUBLIC_SITE_URL or set explicitly
function getCanonicalHost(): string {
  if (process.env.NEXT_PUBLIC_CANONICAL_HOST) return process.env.NEXT_PUBLIC_CANONICAL_HOST
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  if (siteUrl) {
    try { return new URL(siteUrl).host } catch { /* ignore */ }
  }
  return 'magnusconferences.com'
}
const CANONICAL_HOST = getCanonicalHost()

// Tracking params to strip
const TRACKING_PARAMS = ['fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone()

  const host = request.headers.get('host') || ''
  const isLocalhost = host.startsWith('localhost') || host.startsWith('127.0.0.1')

  // The Next app is deployed under /materials-science. Make bare Vercel,
  // localhost, and canonical-host visits enter that base path automatically.
  if (new URL(request.url).pathname === '/') {
    return NextResponse.redirect(new URL('/materials-science/', request.url), 307)
  }

  // ── 1) Force HTTPS (production only, skip for localhost) ──
  if (!isLocalhost && CANONICAL_HOST && request.headers.get('x-forwarded-proto') === 'http') {
    url.protocol = 'https'
    url.host = CANONICAL_HOST
    return NextResponse.redirect(url, 301)
  }

  // ── 2) Canonical host: strip www. and mail. subdomains ──
  if (CANONICAL_HOST && /^(www|mail)\./i.test(host)) {
    url.host = CANONICAL_HOST
    url.protocol = 'https'
    return NextResponse.redirect(url, 301)
  }

  // ── 3) Strip tracking parameters (fbclid, utm_*) ──
  let hasTracking = false
  for (const param of TRACKING_PARAMS) {
    if (url.searchParams.has(param)) {
      url.searchParams.delete(param)
      hasTracking = true
    }
  }
  if (hasTracking) {
    return NextResponse.redirect(url, 301)
  }

  return NextResponse.next()
}

export const config = {
  /*
   * Run middleware only on page/API routes.
   * Excludes: _next internals, favicon, and every public static asset
   * (css, js, images, fonts, documents) — so styles and scripts always load.
   * The root '/' is listed explicitly because the negative-lookahead
   * matcher does not reliably match an empty path in some Next.js
   * versions, which would let the homepage bypass the HTTPS / www /
   * tracking-param redirects.
   */
  matcher: [
    '/',
    '/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:css|js|png|jpg|jpeg|gif|svg|webp|ico|woff2?|ttf|eot|pdf|zip|map)).*)',
  ],
}
