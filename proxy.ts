import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Canonical host — derived from NEXT_PUBLIC_SITE_URL or set explicitly
function getCanonicalHost(): string {
  if (process.env.NEXT_PUBLIC_CANONICAL_HOST) return process.env.NEXT_PUBLIC_CANONICAL_HOST
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  if (siteUrl) {
    try { return new URL(siteUrl).host } catch { /* ignore */ }
  }
  return ''
}
const CANONICAL_HOST = getCanonicalHost()

// Tracking params to strip
const TRACKING_PARAMS = ['fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']

// Paths reachable without a verified site_access cookie. Anything else
// gets redirected to /403. Note: middleware sees paths with basePath
// stripped, so use /login-access, not /materials-science/login-access.
const PUBLIC_PATHS = [
  '/403',
  '/login-access',
]
const PUBLIC_PREFIXES = [
  '/api/access/',     // OTP request + verify
  '/_next/',          // build assets (matcher already excludes most, keep as belt-and-braces)
]

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true
  return PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))
}

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone()

  const host = request.headers.get('host') || ''
  const isLocalhost = host.startsWith('localhost') || host.startsWith('127.0.0.1')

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

  // ── 4) Access gate: require site_access cookie for all non-public paths ──
  if (!isPublicPath(url.pathname)) {
    const hasAccess = request.cookies.get('site_access')?.value
    if (!hasAccess) {
      url.pathname = '/403'
      url.search = ''
      return NextResponse.redirect(url, 307)
    }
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
   * versions, which let the homepage bypass the access gate.
   */
  matcher: [
    '/',
    '/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:css|js|png|jpg|jpeg|gif|svg|webp|ico|woff2?|ttf|eot|pdf|zip|map)).*)',
  ],
}
