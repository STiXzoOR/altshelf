import { image } from '@takumi-rs/helpers'
import { isOptimisableImage } from '@/lib/image-hosts'
import { siteUrl } from '@/lib/site'
import { cardRenderer } from '@/modules/hub/og-renderer'

/** The two widths a card asks for, both among the ones the image route allows. */
export type OgIconWidth = 128 | 384

/** The quality `next/image` asks for, which is the one the route allows. */
const QUALITY = 75

/** Long enough for an icon nobody has asked for yet, and well inside what a crawler waits for a picture. */
const TIMEOUT = 4000

/** The route's answer is a small picture; anything near this is a file it passed on untouched. */
const LIMIT = 2_000_000

/** The sides an icon can have. One pixel is there to count readers; far more is a file that would cost to unpack. */
const SMALLEST = 16
const LARGEST = 2048

/** How each format the renderer reads begins. What a server calls a file is not evidence of what it is. */
const startsLikeOne = (bytes: Uint8Array): boolean => {
  const head = Buffer.from(bytes.subarray(0, 12)).toString('latin1')
  return (
    head.startsWith('\u0089PNG') ||
    head.startsWith('\u00FF\u00D8\u00FF') ||
    (head.startsWith('RIFF') && head.endsWith('WEBP'))
  )
}

const PROBE = 8

/**
 * Whether the renderer can draw these bytes, and draws something. The image route passes a file on untouched when it
 * cannot read it, so a file cut short arrives here with a good beginning, and would fail the whole card or leave a hole
 * in it. Its size is read from its header before it is unpacked.
 */
async function isPicture(bytes: Uint8Array): Promise<boolean> {
  if (!startsLikeOne(bytes)) {
    return false
  }
  const renderer = await cardRenderer()
  try {
    const sides = await renderer.measure(image({ src: bytes }), {})
    if (Math.min(sides.width, sides.height) < SMALLEST || Math.max(sides.width, sides.height) > LARGEST) {
      return false
    }
    const size = { width: PROBE, height: PROBE }
    const pixels = await renderer.render(image({ src: bytes, ...size }), { ...size, format: 'raw' })
    return pixels.some((value, index) => index % 4 === 3 && value > 0)
  } catch {
    // The renderer says why in words only, and every reason is the file's.
    return false
  }
}

/** Formats the renderer cannot read, by name. The image route refuses the first and passes the second on. */
const UNREADABLE = /\.(?:svg|gif)$/i

/**
 * Whether the site's image route would fetch this icon, and answer with a picture. Any other icon is a tile and no
 * failure, so its card is whole and is not drawn again every minute.
 */
export const isAskable = (url: string | undefined): boolean =>
  url !== undefined && isOptimisableImage(url) && !UNREADABLE.test(new URL(url).pathname)

/**
 * One icon, through the site's own image route and so by its rules: the hosts it knows, a size it allows, and its cache.
 * `null` when it did not come, which is a card without that picture and never a failed card.
 */
export async function iconBytes(url: string, width: OgIconWidth): Promise<Uint8Array | null> {
  const query = new URLSearchParams({ url, w: String(width), q: String(QUALITY) })
  try {
    const response = await fetch(siteUrl(`/_next/image?${query.toString()}`), {
      // The formats the renderer reads. The route answers in the first it can make.
      headers: { accept: 'image/webp,image/png,image/jpeg' },
      signal: AbortSignal.timeout(TIMEOUT)
    })
    if (!response.ok || Number(response.headers.get('content-length') ?? 0) > LIMIT) {
      await response.body?.cancel()
      return null
    }
    const bytes = new Uint8Array(await response.arrayBuffer())
    return bytes.length <= LIMIT && (await isPicture(bytes)) ? bytes : null
  } catch (error) {
    // Unreachable, too slow or cut off. Anything else is a mistake of ours.
    if (error instanceof TypeError || error instanceof DOMException) {
      return null
    }
    throw error
  }
}
