import { getUpstreamBaseUrl, problemResponse } from '@/lib/v2/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const FORWARDED_HEADERS = [
  'content-type',
  'content-length',
  'etag',
  'last-modified',
  'cache-control',
  'accept-ranges',
  'content-range',
] as const

function validateMediaSegments(segments: string[]): string | null {
  if (!Array.isArray(segments) || segments.length === 0) return null
  for (const segment of segments) {
    if (!segment || segment === '.' || segment === '..') return null
    if (segment.includes('\\') || segment.includes('\0')) return null
    const lower = segment.toLowerCase()
    if (lower.includes('%2e') || lower.includes('%2f') || lower.includes('%5c')) return null
    try {
      const decoded = decodeURIComponent(segment)
      if (!decoded || decoded === '.' || decoded === '..' || decoded.includes('/') || decoded.includes('\\')) {
        return null
      }
    } catch {
      return null
    }
  }
  return segments.map((s) => encodeURIComponent(s)).join('/')
}

async function handleMediaProxy(
  req: Request,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  const { path } = await context.params
  const encodedPath = validateMediaSegments(path)
  if (!encodedPath) {
    return problemResponse(400, 'Bad Request', 'Chemin media invalide.')
  }

  const upstreamUrl = `${getUpstreamBaseUrl()}/media/${encodedPath}`
  const reqHeaders = new Headers()
  const ifNoneMatch = req.headers.get('if-none-match')
  const ifModifiedSince = req.headers.get('if-modified-since')
  const range = req.headers.get('range')
  if (ifNoneMatch) reqHeaders.set('if-none-match', ifNoneMatch)
  if (ifModifiedSince) reqHeaders.set('if-modified-since', ifModifiedSince)
  if (range) reqHeaders.set('range', range)

  let upstream: Response
  try {
    upstream = await fetch(upstreamUrl, {
      method: req.method,
      headers: reqHeaders,
      signal: req.signal,
      cache: 'no-store',
    })
  } catch {
    if (req.signal.aborted) {
      return new Response(null, { status: 499 })
    }
    return problemResponse(502, 'Bad Gateway', 'Impossible de recuperer le fichier media.')
  }

  if (!upstream.ok && upstream.status !== 304) {
    return problemResponse(
      upstream.status,
      upstream.statusText || 'Media Error',
      upstream.status === 404 ? 'Media introuvable.' : `Erreur media HTTP ${upstream.status}.`,
    )
  }

  const resHeaders = new Headers()
  for (const name of FORWARDED_HEADERS) {
    const value = upstream.headers.get(name)
    if (value) resHeaders.set(name, value)
  }
  if (!resHeaders.has('cache-control')) {
    resHeaders.set('cache-control', 'public, max-age=86400')
  }
  resHeaders.set('x-content-type-options', 'nosniff')

  if (req.method === 'HEAD' || upstream.status === 304) {
    return new Response(null, { status: upstream.status, headers: resHeaders })
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: resHeaders,
  })
}

export const GET = handleMediaProxy
export const HEAD = handleMediaProxy
