import { NextResponse } from 'next/server'
import {
  buildSessionCookieOptions,
  buildUpstreamV2Url,
  forwardUpstreamAuthError,
  isAuthResultPayload,
  problemResponse,
  sanitizeAuthResult,
  SESSION_COOKIE_NAME,
  visitorHeaders,
} from '@/lib/v2/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return problemResponse(400, 'Bad Request', 'Corps JSON invalide.')
  }

  const requestId = req.headers.get('x-request-id')

  try {
    const res = await fetch(buildUpstreamV2Url('auth/register'), {
      method: 'POST',
      headers: {
        ...visitorHeaders(req),
        'Content-Type': 'application/json',
        Accept: 'application/json, application/problem+json',
        ...(requestId ? { 'X-Request-ID': requestId } : {}),
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    })

    if (!res.ok) {
      return forwardUpstreamAuthError(res)
    }

    const data: unknown = await res.json().catch(() => null)
    if (!isAuthResultPayload(data)) {
      return problemResponse(502, 'Bad Gateway', "Le service d'inscription a mal répondu. Réessayez.")
    }

    const response = NextResponse.json(sanitizeAuthResult(data), {
      status: res.status || 201,
      headers: { 'Cache-Control': 'no-store' },
    })
    response.cookies.set(SESSION_COOKIE_NAME, data.token, buildSessionCookieOptions(data.expires_at))
    const upstreamReqId = res.headers.get('x-request-id')
    if (upstreamReqId) response.headers.set('X-Request-ID', upstreamReqId)
    return response
  } catch {
    return problemResponse(502, 'Bad Gateway', 'Le service de connexion ne répond pas. Réessayez dans un instant.')
  }
}
