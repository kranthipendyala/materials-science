import type { NextRequest } from 'next/server'

/**
 * Extract the real client IP from request headers.
 *
 * Priority order:
 *  1. x-real-ip      — set by Vercel edge to the actual client IP (most reliable on Vercel)
 *  2. x-forwarded-for first entry — standard proxy chain header
 *
 * NOTE: This IP is sent to the backend as metadata only.
 * Middleware authentication is cookie-based (site_access), not IP-based,
 * so access control is unaffected if the client IP changes between requests.
 */
export function clientIP(request: NextRequest): string {
  return (
    request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'unknown'
  )
}
