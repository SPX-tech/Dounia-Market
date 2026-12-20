import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const SESSION_COOKIE = 'dounia_session'

// Routes requiring an authenticated session (role enforcement happens via /api/v2/me in layouts).
const PROTECTED = ['/vendeur', '/admin', '/compte', '/checkout', '/messages', '/livreur']

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  const needsAuth = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))
  if (!needsAuth) return NextResponse.next()

  const sessionToken = req.cookies.get(SESSION_COOKIE)?.value
  if (!sessionToken) {
    const url = req.nextUrl.clone()
    url.pathname = '/auth/login'
    url.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/vendeur/:path*',
    '/admin/:path*',
    '/compte/:path*',
    '/checkout/:path*',
    '/messages/:path*',
    '/livreur/:path*',
  ],
}
