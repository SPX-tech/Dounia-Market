import { NextResponse } from 'next/server'
import type { ResponseCookie } from 'next/dist/compiled/@edge-runtime/cookies'
import type { AuthResult, ProblemDetails, SanitizedAuthResult } from './types'
import { SITE_PROBLEM } from './error-messages'

export const SESSION_COOKIE_NAME = 'dounia_session'

const DEFAULT_UPSTREAM_ORIGIN = 'https://api.douniamarket.com'
const MAX_FALLBACK_COOKIE_AGE_SEC = 60 * 60 * 24 * 30

export function getUpstreamBaseUrl(): string {
  const raw =
    process.env.DOUNIA_API_URL || process.env.NEXT_PUBLIC_API_URL || DEFAULT_UPSTREAM_ORIGIN
  return raw.trim().replace(/\/+$/, '').replace(/\/api(?:\/v2)?$/i, '')
}

export function buildUpstreamV2Url(path: string, search = ''): string {
  const clean = path.replace(/^\/+/, '')
  return `${getUpstreamBaseUrl()}/api/v2/${clean}${search}`
}

/**
 * The API limits requests per visitor. Without this header it only sees this server, and every
 * visitor shares one limit.
 */
export function visitorHeaders(req: Request): Record<string, string> {
  const forwarded = req.headers.get('x-forwarded-for')
  return forwarded ? { 'X-Forwarded-For': forwarded } : {}
}

export function buildSessionCookieOptions(expiresAt?: string): Partial<ResponseCookie> {
  const isProd = process.env.NODE_ENV === 'production'
  const opts: Partial<ResponseCookie> = {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: isProd,
  }

  if (expiresAt) {
    const parsed = Date.parse(expiresAt)
    if (Number.isFinite(parsed)) {
      const maxAge = Math.max(0, Math.floor((parsed - Date.now()) / 1000))
      opts.maxAge = maxAge
      opts.expires = new Date(parsed)
      return opts
    }
  }

  opts.maxAge = MAX_FALLBACK_COOKIE_AGE_SEC
  return opts
}

export function buildClearSessionCookieOptions(): Partial<ResponseCookie> {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 0,
    expires: new Date(0),
  }
}

export function sanitizeAuthResult(payload: AuthResult): SanitizedAuthResult {
  return {
    expires_at: payload.expires_at,
    session: payload.session,
    user: payload.user,
  }
}

export function problemResponse(
  status: number,
  title: string,
  detail: string,
  extra?: Partial<ProblemDetails>,
): NextResponse {
  const body: ProblemDetails = {
    type: extra?.type ?? SITE_PROBLEM,
    title,
    status,
    detail,
    ...(extra?.instance ? { instance: extra.instance } : {}),
    ...(extra?.errors ? { errors: extra.errors } : {}),
  }

  return NextResponse.json(body, {
    status,
    headers: {
      'Content-Type': 'application/problem+json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}

export async function forwardUpstreamAuthError(res: Response): Promise<NextResponse> {
  const contentType = res.headers.get('content-type') || ''
  const requestId = res.headers.get('x-request-id')
  const headers: Record<string, string> = {
    'Cache-Control': 'no-store',
    'Content-Type': contentType.includes('problem+json')
      ? contentType
      : contentType.includes('json')
        ? 'application/json; charset=utf-8'
        : 'application/problem+json; charset=utf-8',
  }
  if (requestId) headers['X-Request-ID'] = requestId

  if (contentType.includes('json')) {
    const raw = await res.text().catch(() => '')
    if (raw) {
      return new NextResponse(raw, { status: res.status, headers })
    }
  }

  const text = await res.text().catch(() => '')
  return problemResponse(
    res.status,
    res.statusText || 'Error',
    text || `Upstream returned HTTP ${res.status}`,
  )
}

export function isAuthResultPayload(data: unknown): data is AuthResult {
  if (!data || typeof data !== 'object') return false
  const candidate = data as Partial<AuthResult>
  return (
    typeof candidate.token === 'string' &&
    candidate.token.length > 0 &&
    typeof candidate.user === 'object' &&
    candidate.user !== null &&
    typeof candidate.session === 'object' &&
    candidate.session !== null
  )
}

export function shouldClearCookieFromHeader(setCookieHeader: string | null): boolean {
  if (!setCookieHeader) return false
  if (!setCookieHeader.includes(`${SESSION_COOKIE_NAME}=`)) return false
  return /max-age=(?:0|-\d+)/i.test(setCookieHeader) || /expires=thu,\s*01\s*jan\s*1970/i.test(setCookieHeader)
}
