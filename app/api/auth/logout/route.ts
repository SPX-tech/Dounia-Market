import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  buildClearSessionCookieOptions,
  buildUpstreamV2Url,
  forwardUpstreamAuthError,
  SESSION_COOKIE_NAME,
  visitorHeaders,
} from '@/lib/v2/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value
  const requestId = req.headers.get('x-request-id')
  const clearOpts = buildClearSessionCookieOptions()

  if (!token) {
    const response = NextResponse.json(
      { revoked: false },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    )
    response.cookies.set(SESSION_COOKIE_NAME, '', clearOpts)
    return response
  }

  try {
    const res = await fetch(buildUpstreamV2Url('auth/logout'), {
      method: 'POST',
      headers: {
        ...visitorHeaders(req),
        Accept: 'application/json, application/problem+json',
        Authorization: `Bearer ${token}`,
        ...(requestId ? { 'X-Request-ID': requestId } : {}),
      },
      cache: 'no-store',
    })

    if (!res.ok && res.status !== 401) {
      const errorRes = await forwardUpstreamAuthError(res)
      errorRes.cookies.set(SESSION_COOKIE_NAME, '', clearOpts)
      return errorRes
    }

    const data = res.ok ? await res.json().catch(() => ({ revoked: true })) : { revoked: false }
    const response = NextResponse.json(data, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    })
    response.cookies.set(SESSION_COOKIE_NAME, '', clearOpts)
    const upstreamReqId = res.headers.get('x-request-id')
    if (upstreamReqId) response.headers.set('X-Request-ID', upstreamReqId)
    return response
  } catch {
    const response = NextResponse.json(
      {
        type: 'about:blank',
        title: 'Bad Gateway',
        status: 502,
        detail: 'Session locale effacee, revocation serveur indisponible.',
      },
      {
        status: 502,
        headers: {
          'Content-Type': 'application/problem+json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      },
    )
    response.cookies.set(SESSION_COOKIE_NAME, '', clearOpts)
    return response
  }
}
