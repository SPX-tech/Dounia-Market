import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  buildClearSessionCookieOptions,
  buildUpstreamV2Url,
  forwardUpstreamAuthError,
  problemResponse,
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
    const res = problemResponse(401, 'Unauthorized', 'Aucune session active.')
    res.cookies.set(SESSION_COOKIE_NAME, '', clearOpts)
    return res
  }

  try {
    const res = await fetch(buildUpstreamV2Url('auth/logout-all'), {
      method: 'POST',
      headers: {
        ...visitorHeaders(req),
        Accept: 'application/json, application/problem+json',
        Authorization: `Bearer ${token}`,
        ...(requestId ? { 'X-Request-ID': requestId } : {}),
      },
      cache: 'no-store',
    })

    if (!res.ok) {
      const errorRes = await forwardUpstreamAuthError(res)
      if (res.status === 401) {
        errorRes.cookies.set(SESSION_COOKIE_NAME, '', clearOpts)
      }
      return errorRes
    }

    const data = await res.json().catch(() => ({ revoked_count: 0 }))
    const response = NextResponse.json(data, {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    })
    response.cookies.set(SESSION_COOKIE_NAME, '', clearOpts)
    const upstreamReqId = res.headers.get('x-request-id')
    if (upstreamReqId) response.headers.set('X-Request-ID', upstreamReqId)
    return response
  } catch {
    return problemResponse(502, 'Bad Gateway', 'Le service de connexion ne répond pas. Réessayez dans un instant.')
  }
}
