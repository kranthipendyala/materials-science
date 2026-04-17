import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { clientIP } from '@/lib/ip'

/** GET /api/ip-access/status
 *  Proxies to API_BASE_URL/ip-access/status
 *  Passes the caller's IP so the backend can return its authorisation record.
 */
export async function GET(request: NextRequest) {
  const apiBase = process.env.CMS_API_BASE_URL
  if (!apiBase) {
    return NextResponse.json({ success: false, message: 'API not configured' }, { status: 503 })
  }

  const ip = clientIP(request)
  const url = new URL(`${apiBase}/ip-access/status`)
  url.searchParams.set('ip', ip)

  const res = await fetch(url.toString(), {
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null)

  if (!res) {
    return NextResponse.json({ success: false, message: 'Service unavailable.' }, { status: 503 })
  }

  const data = await res.json()
  return NextResponse.json(data, { status: res.status })
}
