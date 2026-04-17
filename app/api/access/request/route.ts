import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { sendAdminEmail, getTeamName } from '@/lib/email/send'

function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

function buildOtpEmailHtml(otp: string, name: string, teamName: string): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Your OTP Code</title></head>
<body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;padding:40px 0;">
  <tr><td align="center">
    <table width="480" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
      <tr><td style="background:linear-gradient(135deg,#42328f,#2e2470);padding:28px 32px;text-align:center;color:#fff;">
        <div style="font-size:22px;font-weight:700;">${teamName}</div>
        <div style="font-size:13px;margin-top:6px;opacity:0.85;">Access Verification</div>
      </td></tr>
      <tr><td style="padding:32px;">
        <p style="margin:0 0 16px;font-size:15px;color:#333;">Hello <strong>${name}</strong>,</p>
        <p style="margin:0 0 24px;font-size:15px;color:#333;">Your one-time password (OTP) for accessing the conference website is:</p>
        <div style="text-align:center;margin:0 0 24px;">
          <span style="display:inline-block;font-size:32px;font-weight:700;letter-spacing:8px;color:#42328f;background:#eeeff6;padding:14px 28px;border-radius:8px;border:2px dashed #b9b3d6;">${otp}</span>
        </div>
        <p style="margin:0 0 8px;font-size:13px;color:#888;">This OTP is valid for <strong>5 minutes</strong>. Do not share it with anyone.</p>
        <p style="margin:0;font-size:13px;color:#888;">If you did not request this, please ignore this email.</p>
      </td></tr>
      <tr><td style="background:#fafafa;padding:16px 32px;text-align:center;font-size:12px;color:#aaa;border-top:1px solid #eee;">
        &copy; ${new Date().getFullYear()} ${teamName}. All rights reserved.
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, phone } = body

    if (!name || !email) {
      return NextResponse.json(
        { success: false, message: 'Name and email are required' },
        { status: 400 }
      )
    }

    if (!String(email).toLowerCase().trim().endsWith('@magnusgroup.co.in')) {
      return NextResponse.json(
        { success: false, message: 'You do not have permission to access this site.' },
        { status: 403 }
      )
    }

    const apiBase = process.env.CMS_API_BASE_URL

    // ── Submit to CMS API (for logging / IP tracking) ────────────────────
    if (apiBase) {
      try {
        await fetch(`${apiBase}/ip-access/submit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, phone }),
          signal: AbortSignal.timeout(8000),
        })
      } catch (err) {
        console.warn('[access/request] CMS API unreachable:', err)
      }
    }

    // ── Generate OTP and send via Brevo ──────────────────────────────────
    const otp = generateOTP()
    const teamName = await getTeamName().catch(() => 'Magnus Group')

    await sendAdminEmail({
      to: email,
      subject: `${otp} is your OTP for ${teamName}`,
      html: buildOtpEmailHtml(otp, name, teamName),
    })

    // Store OTP in secure cookie for verification
    const sessionPayload = Buffer.from(
      JSON.stringify({ otp, email, expires: Date.now() + 5 * 60 * 1000 })
    ).toString('base64')

    const response = NextResponse.json({ success: true, message: 'OTP sent to your email' })
    response.cookies.set('_otp_session', sessionPayload, {
      httpOnly: true,
      maxAge: 300,
      path: '/',
      sameSite: 'strict',
    })
    return response
  } catch (err) {
    console.error('[access/request]', err)
    const detail = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json(
      { success: false, message: `Failed to send OTP: ${detail}` },
      { status: 500 }
    )
  }
}
