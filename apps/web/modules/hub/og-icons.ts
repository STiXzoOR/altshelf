import { isOptimisableImage } from '@/lib/image-hosts'
import { siteUrl } from '@/lib/site'

/** The two widths a card asks for, both among the ones the image route allows. */
export type OgIconWidth = 128 | 384

/** The quality `next/image` asks for, which is the one the route allows. */
const QUALITY = 75

/** Long enough for an icon nobody has asked for yet, and well inside what a crawler waits for a picture. */
const TIMEOUT = 4000

/** The route's answer is a small picture; anything near this is a file it passed on untouched. */
const LIMIT = 2_000_000

/** How each format the renderer reads begins. What a server calls a file is not evidence of what it is. */
const isPicture = (bytes: Uint8Array): boolean => {
  const head = Buffer.from(bytes.subarray(0, 12)).toString('latin1')
  return (
    head.startsWith('\u0089PNG') ||
    head.startsWith('\u00FF\u00D8\u00FF') ||
    (head.startsWith('RIFF') && head.endsWith('WEBP'))
  )
}

/** Whether the site's image route would fetch this icon. An icon from any other host is a tile, and no failure. */
export const isAskable = isOptimisableImage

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
    return bytes.length <= LIMIT && isPicture(bytes) ? bytes : null
  } catch (error) {
    // Unreachable, too slow or cut off. Anything else is a mistake of ours.
    if (error instanceof TypeError || error instanceof DOMException) {
      return null
    }
    throw error
  }
}
