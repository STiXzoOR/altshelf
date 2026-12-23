import { localePath } from '@/i18n/paths'
import { truncate } from '@/modules/hub/og-words'

/** §7.7 fixes the size. Every scraper crops to its own aspect ratio from this one. */
export const OG_SIZE = { width: 1200, height: 630 } as const

/** Two sentences. A description can be a publisher's whole page, and this is read aloud. */
const ALT_LIMIT = 200

interface SharedPage {
  title: string
  description: string
  /** The page's path without its language, as its canonical link has it. */
  path: string
  locale: string
}

export interface ShareImage {
  url: string
  width: number
  height: number
  type: 'image/png'
  alt: string
}

/**
 * A page's share image, as its metadata names it: the page's own address with `opengraph-image` after it.
 *
 * It is written here and not left to Next, which would write where the file is in the tree, with the hidden store in it
 * (ADR 0048). `lib/store-routes.ts` maps this address onto that one.
 */
export function shareImage(page: SharedPage): ShareImage {
  return {
    url: `${localePath(page.locale, page.path === '/' ? '' : page.path)}/opengraph-image`,
    ...OG_SIZE,
    type: 'image/png',
    alt: truncate(`${page.title}: ${page.description}`.replaceAll(/\s+/g, ' ').trim(), ALT_LIMIT)
  }
}
