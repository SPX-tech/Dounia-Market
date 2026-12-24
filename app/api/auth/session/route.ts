import { NextRequest, NextResponse } from 'next/server'
import type { User } from '@/lib/v2/types'
import {
  SESSION_COOKIE_NAME,
  buildClearSessionCookieOptions,
  buildUpstreamV2Url,
  visitorHeaders,
} from '@/lib/v2/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
  if (!token) {
    return NextResponse.json(
      { authenticated: false, user: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  try {
    const upstreamRes = await fetch(buildUpstreamV2Url('me'), {
      method: 'GET',
      headers: {
        ...visitorHeaders(request),
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    })

    if (upstreamRes.status === 401 || upstreamRes.status === 403) {
      const response = NextResponse.json(
        { authenticated: false, user: null },
        { status: 200, headers: { 'Cache-Control': 'no-store' } },
      )
      response.cookies.set(SESSION_COOKIE_NAME, '', buildClearSessionCookieOptions())
      return response
    }

    if (!upstreamRes.ok) {
      return NextResponse.json(
        { authenticated: false, user: null },
        { status: 200, headers: { 'Cache-Control': 'no-store' } },
      )
    }

    const user = (await upstreamRes.json()) as User
    return NextResponse.json(
      { authenticated: true, user },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    )
  } catch {
    return NextResponse.json(
      { authenticated: false, user: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
