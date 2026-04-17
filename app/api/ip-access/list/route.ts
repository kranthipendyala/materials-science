import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

/** GET /api/ip-access/list
 *  Proxies to API_BASE_URL/ip-access/list
 *  Forwards any query params (e.g. ?page=1&limit=20) to the backend.
 */
export async function GET(request: NextRequest) {
  const apiBase = process.env.CMS_API_BASE_URL
  if (!apiBase) {
    return NextResponse.json({ success: false, message: 'API not configured' }, { status: 503 })
  }

  const upstream = new URL(`${apiBase}/ip-access/list`)
  // Forward any query params the caller sent
  request.nextUrl.searchParams.forEach((value, key) => {
    upstream.searchParams.set(key, value)
  })

  const res = await fetch(upstream.toString(), {
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null)

  if (!res) {
    return NextResponse.json({ success: false, message: 'Service unavailable.' }, { status: 503 })
  }

  const data = await res.json()
  return NextResponse.json(data, { status: res.status })
}
