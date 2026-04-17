import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

type Params = { params: Promise<{ id: string }> }

/** PUT /api/ip-access/:id  — Update an IP record */
export async function PUT(request: NextRequest, { params }: Params) {
  const apiBase = process.env.CMS_API_BASE_URL
  if (!apiBase) {
    return NextResponse.json({ success: false, message: 'API not configured' }, { status: 503 })
  }

  const { id } = await params
  const body = await request.json().catch(() => ({}))

  const res = await fetch(`${apiBase}/ip-access/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null)

  if (!res) {
    return NextResponse.json({ success: false, message: 'Service unavailable.' }, { status: 503 })
  }

  const data = await res.json()
  return NextResponse.json(data, { status: res.status })
}

/** DELETE /api/ip-access/:id  — Revoke IP access */
export async function DELETE(_request: NextRequest, { params }: Params) {
  const apiBase = process.env.CMS_API_BASE_URL
  if (!apiBase) {
    return NextResponse.json({ success: false, message: 'API not configured' }, { status: 503 })
  }

  const { id } = await params

  const res = await fetch(`${apiBase}/ip-access/${id}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(8000),
  }).catch(() => null)

  if (!res) {
    return NextResponse.json({ success: false, message: 'Service unavailable.' }, { status: 503 })
  }

  const data = await res.json()
  return NextResponse.json(data, { status: res.status })
}
