import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const ACCESS_COOKIE_MAX_AGE = 24 * 60 * 60  // 24 hours

function setAccessCookie(response: NextResponse, token: string) {
  response.cookies.set('site_access', token, {
    httpOnly: true,
    maxAge: ACCESS_COOKIE_MAX_AGE,
    path: '/',
    sameSite: 'strict',
  })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, otp } = body

    if (!email || !otp) {
      return NextResponse.json(
        { success: false, message: 'Email and OTP are required' },
        { status: 400 }
      )
    }

    // ── Verify OTP from cookie session ───────────────────────────────────
    const sessionCookie = request.cookies.get('_otp_session')?.value
    if (!sessionCookie) {
      return NextResponse.json(
        { success: false, message: 'OTP session expired. Please request a new OTP.' },
        { status: 400 }
      )
    }

    let session: { otp: string; email: string; expires: number }
    try {
      session = JSON.parse(Buffer.from(sessionCookie, 'base64').toString())
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid session. Please request a new OTP.' },
        { status: 400 }
      )
    }

    if (Date.now() > session.expires) {
      return NextResponse.json(
        { success: false, message: 'OTP has expired. Please request a new one.' },
        { status: 400 }
      )
    }

    if (session.email !== email || session.otp !== otp) {
      return NextResponse.json(
        { success: false, message: 'Invalid OTP. Please try again.' },
        { status: 400 }
      )
    }

    // ── Grant access ─────────────────────────────────────────────────────
    const response = NextResponse.json({ success: true, message: 'Access granted' })
    setAccessCookie(response, `granted_${Date.now()}`)
    response.cookies.delete('_otp_session')
    return response
  } catch (err) {
    console.error('[access/verify]', err)
    return NextResponse.json(
      { success: false, message: 'Something went wrong. Please try again.' },
      { status: 500 }
    )
  }
}
