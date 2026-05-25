'use client'

import { useState, useEffect, useRef, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { withBase } from '@/lib/basePath'

const BRAND = '#42328f'
const BRAND_DARK = '#2e2470'
const BRAND_LIGHT = '#eeeff6'

// Alphanumeric pool — excludes visually ambiguous chars (0, O, 1, I, l)
const CAPTCHA_CHARS = '23456789abcdefghjkmnpqrstuvwxyz'
const CAPTCHA_LEN = 5

function generateCode() {
  return Array.from({ length: CAPTCHA_LEN }, () =>
    CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)]
  ).join('')
}

function drawCaptcha(canvas: HTMLCanvasElement, code: string) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const W = canvas.width   // 140
  const H = canvas.height  // 52

  // Background
  ctx.fillStyle = '#f9f6ee'
  ctx.fillRect(0, 0, W, H)

  // Noise lines
  for (let i = 0; i < 6; i++) {
    ctx.beginPath()
    ctx.moveTo(Math.random() * W, Math.random() * H)
    ctx.bezierCurveTo(
      Math.random() * W, Math.random() * H,
      Math.random() * W, Math.random() * H,
      Math.random() * W, Math.random() * H,
    )
    ctx.strokeStyle = `hsla(${Math.random() * 360},60%,55%,0.55)`
    ctx.lineWidth = 1.2
    ctx.stroke()
  }

  // Characters
  const charW = W / CAPTCHA_LEN
  code.split('').forEach((ch, i) => {
    ctx.save()
    ctx.translate(charW * i + charW / 2, H / 2 + (Math.random() - 0.5) * 8)
    ctx.rotate((Math.random() - 0.5) * 0.45)
    const size = 20 + Math.random() * 6
    ctx.font = `bold ${size}px Arial, sans-serif`
    ctx.fillStyle = `hsl(${Math.random() * 360},65%,28%)`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(ch, 0, 0)
    ctx.restore()
  })

  // Noise dots
  for (let i = 0; i < 40; i++) {
    ctx.beginPath()
    ctx.arc(Math.random() * W, Math.random() * H, Math.random() * 1.5, 0, Math.PI * 2)
    ctx.fillStyle = `hsla(${Math.random() * 360},60%,40%,0.5)`
    ctx.fill()
  }
}

// ── style constants ─────────────────────────────────────────────────────────

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.82rem',
  fontWeight: 600,
  color: '#444',
  marginBottom: '0.3rem',
  letterSpacing: '0.3px',
}

const inputStyle: React.CSSProperties = {
  display: 'block',
  width: '100%',
  padding: '0.65rem 0.85rem',
  border: '1.5px solid #ddd',
  borderRadius: '7px',
  fontSize: '0.9rem',
  color: '#333',
  background: '#fafafa',
  outline: 'none',
  boxSizing: 'border-box',
}

const btn = (disabled: boolean): React.CSSProperties => ({
  display: 'block',
  width: '100%',
  padding: '0.8rem 1rem',
  background: disabled ? '#9890b8' : BRAND,
  color: '#fff',
  border: 'none',
  borderRadius: '7px',
  fontSize: '0.95rem',
  fontWeight: 700,
  cursor: disabled ? 'not-allowed' : 'pointer',
  letterSpacing: '0.5px',
  transition: 'background 0.2s',
})

const fmt = (s: number) =>
  `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`

// ── main component ──────────────────────────────────────────────────────────

function AccessFormInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const from = searchParams.get('from') || '/'

  const [step, setStep] = useState<'form' | 'otp'>('form')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [timer, setTimer] = useState(300)
  const [canResend, setCanResend] = useState(false)

  // CAPTCHA
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const captchaCodeRef = useRef<string>('')
  const [captchaInput, setCaptchaInput] = useState('')
  const [captchaErr, setCaptchaErr] = useState(false)

  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const refreshCaptcha = useCallback(() => {
    const code = generateCode()
    captchaCodeRef.current = code
    setCaptchaInput('')
    setCaptchaErr(false)
    if (canvasRef.current) drawCaptcha(canvasRef.current, code)
  }, [])

  // Draw CAPTCHA on first mount
  useEffect(() => { refreshCaptcha() }, [refreshCaptcha])

  // OTP countdown
  useEffect(() => {
    if (step !== 'otp') return
    setTimer(300)
    setCanResend(false)
    intervalRef.current = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) { clearInterval(intervalRef.current!); setCanResend(true); return 0 }
        return prev - 1
      })
    }, 1000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [step])

  // ── step 1 ──────────────────────────────────────────────────────────────

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate CAPTCHA (case-insensitive)
    if (captchaInput.toLowerCase() !== captchaCodeRef.current.toLowerCase()) {
      setCaptchaErr(true)
      refreshCaptcha()
      return
    }

    setError('')
    setLoading(true)
    try {
      const res = await fetch(withBase('/api/access/request'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone }),
      })
      const data = await res.json()
      if (data.success) {
        setDigits(['', '', '', '', '', ''])
        setStep('otp')
      } else {
        setError(data.message || 'Failed to send OTP. Please try again.')
        refreshCaptcha()
      }
    } catch {
      setError('Network error. Please try again.')
      refreshCaptcha()
    } finally {
      setLoading(false)
    }
  }

  // ── OTP digit helpers ────────────────────────────────────────────────────

  const handleDigitChange = (i: number, val: string) => {
    if (!/^\d?$/.test(val)) return
    const next = [...digits]; next[i] = val; setDigits(next)
    if (val && i < 5) otpRefs.current[i + 1]?.focus()
  }

  const handleDigitKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) otpRefs.current[i - 1]?.focus()
  }

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault()
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    const next = ['', '', '', '', '', '']; text.split('').forEach((c, i) => { next[i] = c })
    setDigits(next); otpRefs.current[Math.min(text.length, 5)]?.focus()
  }

  // ── step 2 ──────────────────────────────────────────────────────────────

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const otp = digits.join('')
    if (otp.length !== 6) { setError('Please enter the complete 6-digit OTP'); return }
    setError(''); setLoading(true)
    try {
      const res = await fetch(withBase('/api/access/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp }),
      })
      const data = await res.json()
      if (data.success) {
        router.push(from === '/access' ? '/' : from); router.refresh()
      } else {
        setError(data.message || 'Invalid OTP. Please try again.')
        setDigits(['', '', '', '', '', '']); otpRefs.current[0]?.focus()
      }
    } catch {
      setError('Network error. Please try again.')
    } finally { setLoading(false) }
  }

  const handleResend = async () => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setError(''); setDigits(['', '', '', '', '', '']); setLoading(true)
    try {
      const res = await fetch(withBase('/api/access/request'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone }),
      })
      const data = await res.json()
      if (data.success) { setStep('form'); setTimeout(() => setStep('otp'), 10) }
      else setError(data.message || 'Failed to resend OTP.')
    } catch { setError('Network error. Please try again.') }
    finally { setLoading(false) }
  }

  const otpComplete = digits.join('').length === 6

  // ── render ───────────────────────────────────────────────────────────────

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 99999,
      background: 'rgba(15,15,25,0.88)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem', fontFamily: 'Arial, Helvetica, sans-serif',
    }}>
      <style>{`
        #wrapper > header,
        #wrapper > footer,
        #wrapper > .container-fluid.hybrid-text,
        #wrapper > section.top-header,
        #wrapper > .flash-bar,
        .icon-bar,
        #goToTop { display: none !important; }
      `}</style>

      <div style={{
        background: '#fff', borderRadius: '14px',
        boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
        width: '100%', maxWidth: '440px', overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          background: `linear-gradient(135deg, ${BRAND} 0%, ${BRAND_DARK} 100%)`,
          padding: '1.75rem 2rem 1.5rem', textAlign: 'center', color: '#fff',
        }}>
          <div style={{ fontSize: '0.7rem', letterSpacing: '2.5px', textTransform: 'uppercase', opacity: 0.8, marginBottom: '0.4rem' }}>
            Conference Website
          </div>
          <div style={{ fontSize: '1.45rem', fontWeight: 700, lineHeight: 1.25 }}>Access Verification</div>
          <div style={{ marginTop: '0.45rem', fontSize: '0.83rem', opacity: 0.85 }}>
            {step === 'form' ? 'Enter your details to receive an OTP' : `OTP sent to ${email}`}
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '1.75rem 2rem 2rem' }}>
          {/* Step indicator */}
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem' }}>
            {(['form', 'otp'] as const).map((s, i) => {
              const active = step === s
              const done = step === 'otp' && s === 'form'
              return (
                <div key={s} style={{ display: 'flex', alignItems: 'center', flex: i === 0 ? 1 : 'none' }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
                    background: done ? '#4caf50' : active ? BRAND : '#e0e0e0',
                    color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.72rem', fontWeight: 700,
                  }}>
                    {done ? '✓' : i + 1}
                  </div>
                  <span style={{ marginLeft: '0.35rem', fontSize: '0.75rem', fontWeight: active || done ? 700 : 400, color: active ? BRAND : done ? '#4caf50' : '#aaa' }}>
                    {s === 'form' ? 'Your Details' : 'Verify OTP'}
                  </span>
                  {i === 0 && <div style={{ flex: 1, height: 2, background: done ? '#4caf50' : '#e0e0e0', margin: '0 0.75rem', borderRadius: 2 }} />}
                </div>
              )
            })}
          </div>

          {/* Error */}
          {error && (
            <div style={{ background: '#fff3f3', border: '1px solid #f5c6c6', borderRadius: '7px', padding: '0.6rem 0.85rem', marginBottom: '1rem', fontSize: '0.83rem', color: '#c62828' }}>
              {error}
            </div>
          )}

          {/* ── Step 1: form ── */}
          {step === 'form' && (
            <form onSubmit={handleFormSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Full Name <span style={{ color: 'red' }}>*</span></label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your full name" required style={inputStyle} />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={labelStyle}>Email Address <span style={{ color: 'red' }}>*</span></label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" required style={inputStyle} />
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <label style={labelStyle}>
                  Phone Number{' '}
                  <span style={{ color: '#aaa', fontWeight: 400, fontSize: '0.73rem' }}>(optional)</span>
                </label>
                <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. +1 234 567 8900" style={inputStyle} />
              </div>

              {/* ── CAPTCHA ── */}
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={labelStyle}>Captcha Code: <span style={{ color: 'red' }}>*</span></label>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  {/* Image + regenerate */}
                  <div style={{ flexShrink: 0 }}>
                    <canvas
                      ref={canvasRef}
                      width={140}
                      height={52}
                      style={{
                        border: `1.5px solid ${captchaErr ? '#e53935' : BRAND}`,
                        borderRadius: '6px',
                        display: 'block',
                        cursor: 'pointer',
                      }}
                      title="Click to refresh"
                      onClick={refreshCaptcha}
                    />
                    <button
                      type="button"
                      onClick={refreshCaptcha}
                      style={{
                        marginTop: '0.3rem',
                        background: 'none', border: 'none', padding: 0,
                        color: BRAND, fontSize: '0.75rem', cursor: 'pointer',
                        textDecoration: 'underline', display: 'block',
                      }}
                    >
                      Generate new code
                    </button>
                  </div>

                  {/* Enter captcha input */}
                  <div style={{ flex: 1 }}>
                    <label style={{ ...labelStyle, marginBottom: '0.3rem' }}>Enter Captcha:</label>
                    <input
                      type="text"
                      value={captchaInput}
                      onChange={(e) => { setCaptchaInput(e.target.value); setCaptchaErr(false) }}
                      placeholder="Enter Code"
                      autoComplete="off"
                      maxLength={CAPTCHA_LEN}
                      required
                      style={{
                        ...inputStyle,
                        borderColor: captchaErr ? '#e53935' : '#ddd',
                        letterSpacing: '0.15em',
                      }}
                    />
                    {captchaErr && (
                      <div style={{ fontSize: '0.75rem', color: '#e53935', marginTop: '0.25rem' }}>
                        Incorrect code — a new one has been generated
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <button type="submit" disabled={loading} style={btn(loading)}>
                {loading ? 'Sending OTP…' : 'Send OTP →'}
              </button>
            </form>
          )}

          {/* ── Step 2: OTP ── */}
          {step === 'otp' && (
            <form onSubmit={handleOtpSubmit}>
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ ...labelStyle, textAlign: 'center', display: 'block' }}>Enter the 6-digit OTP</label>
                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', marginTop: '0.6rem' }}>
                  {digits.map((d, i) => (
                    <input
                      key={i}
                      ref={(el) => { otpRefs.current[i] = el }}
                      type="text" inputMode="numeric" maxLength={1} value={d}
                      onChange={(e) => handleDigitChange(i, e.target.value)}
                      onKeyDown={(e) => handleDigitKeyDown(i, e)}
                      onPaste={handlePaste}
                      style={{
                        width: '48px', height: '52px', textAlign: 'center',
                        fontSize: '1.4rem', fontWeight: 700, boxSizing: 'border-box',
                        border: `2px solid ${d ? BRAND : '#ddd'}`, borderRadius: '8px',
                        outline: 'none', color: BRAND,
                        background: d ? BRAND_LIGHT : '#fafafa',
                        transition: 'border-color 0.15s, background 0.15s',
                      }}
                    />
                  ))}
                </div>
              </div>

              <div style={{ textAlign: 'center', marginBottom: '1.25rem', fontSize: '0.83rem', color: '#666' }}>
                {canResend ? (
                  <>OTP expired.{' '}
                    <button type="button" onClick={handleResend} disabled={loading}
                      style={{ background: 'none', border: 'none', color: BRAND, cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: '0.83rem', textDecoration: 'underline', padding: 0 }}>
                      Resend OTP
                    </button>
                  </>
                ) : (
                  <>Resend in <strong style={{ color: BRAND }}>{fmt(timer)}</strong></>
                )}
              </div>

              <button type="submit" disabled={loading || !otpComplete} style={btn(loading || !otpComplete)}>
                {loading ? 'Verifying…' : 'Verify & Access →'}
              </button>

              <button type="button" onClick={() => { setStep('form'); setError(''); refreshCaptcha() }}
                style={{ display: 'block', width: '100%', marginTop: '0.75rem', padding: '0.5rem', background: 'none', border: 'none', color: '#888', fontSize: '0.82rem', cursor: 'pointer', textDecoration: 'underline' }}>
                ← Change details
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default function AccessPage() {
  return (
    <Suspense>
      <AccessFormInner />
    </Suspense>
  )
}
