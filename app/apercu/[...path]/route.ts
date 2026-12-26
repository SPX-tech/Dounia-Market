import sharp from 'sharp'
import { PHOTO_PATH } from '@/lib/share'
import { getUpstreamBaseUrl, problemResponse } from '@/lib/v2/server'

/**
 * A photo as link previews want it. WhatsApp shows no picture above 600 KB, and phones take photos of several MB.
 * Each one is made at the first request, then kept in memory: a photo never changes under the same address.
 */
export const runtime = 'nodejs'
export const dynamic = 'force-static'

const WIDTH = 1200
const HEIGHT = 630

export function generateStaticParams() {
  return []
}

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const path = (await params).path.join('/')
  if (!PHOTO_PATH.test(path)) return problemResponse(404, 'Not Found', 'Photo introuvable.')

  const upstream = await fetch(`${getUpstreamBaseUrl()}/media/${path}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(8_000),
  })
  if (upstream.status === 404) return problemResponse(404, 'Not Found', 'Photo introuvable.')
  if (!upstream.ok) throw new Error(`photo ${path}: the API answered ${upstream.status}`)

  return new Response(new Uint8Array(await preview(Buffer.from(await upstream.arrayBuffer()))), {
    headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable' },
  })
}

/** The whole photo, in front of a blurred copy of itself that fills the sides. */
async function preview(photo: Buffer): Promise<Buffer> {
  const front = await sharp(photo)
    .autoOrient()
    .resize(WIDTH, HEIGHT, { fit: 'inside' })
    .flatten({ background: '#ffffff' })
    .toColourspace('srgb')
    .png({ compressionLevel: 0 })
    .toBuffer()
  const sides = await sharp(front).resize(80, 42, { fit: 'cover' }).blur(3).png().toBuffer()
  return sharp(sides)
    .resize(WIDTH, HEIGHT, { fit: 'fill' })
    .composite([{ input: front }])
    .jpeg({ quality: 76, mozjpeg: true })
    .toBuffer()
}
