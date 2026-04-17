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

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone()
  const { pathname } = url

  const host = request.headers.get('host') || ''
  const isLocalhost = host.startsWith('localhost') || host.startsWith('127.0.0.1')
  const isLocalIP = isLocalhost || host.startsWith('192.168.') || host.startsWith('10.') || host.startsWith('172.')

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

  // ── 4) Access control ──
  const PUBLIC_PREFIXES = ['/login-access', '/403', '/api/access', '/register/payment', '/api/payments', '/api/form-submissions', '/api/trying-local']

  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  // Silence unused-var warning (isLocalIP retained for future use)
  void isLocalIP

  const accessToken = request.cookies.get('site_access')?.value
  if (!accessToken) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      )
    }

    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/403'
    redirectUrl.search = ''
    return NextResponse.redirect(redirectUrl)
  }

  return NextResponse.next()
}

export const config = {
  /*
   * Run middleware only on page/API routes.
   * Excludes: _next internals, favicon, and every public static asset
   * (css, js, images, fonts, documents) — so styles and scripts always load.
   */
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:css|js|png|jpg|jpeg|gif|svg|webp|ico|woff2?|ttf|eot|pdf|zip|map)).*)',
  ],
}
