import type { Metadata } from 'next'
import { getLocale } from 'next-intl/server'
import { shareImage } from '@/modules/hub/og-address'

/**
 * What a page tells a link preview.
 *
 * §7.7 wants a title, a description, a canonical and Open Graph on every page. Building them in one place is what
 * stops five pages each deciding for themselves whether the canonical carries the trailing slash.
 *
 * A page whose subject does not exist returns an empty object rather than a title: it is about to answer 404, and
 * a title would put the slug someone guessed into a preview card.
 */
interface PageMetadata {
  title: string
  description: string
  canonical: string
  /** The path of the page whose share image this one has, where it is not its own: a list's, for each page of it. */
  picture?: string | undefined
}

/** The half a chat or a feed reads, for a page whose title and description are the site's own. */
export async function sharePreview(page: PageMetadata): Promise<Pick<Metadata, 'openGraph' | 'twitter'>> {
  const locale = await getLocale()

  return {
    openGraph: {
      type: 'website',
      siteName: 'AltShelf',
      title: page.title,
      description: page.description,
      url: page.canonical,
      // Named here, because the address Next would write for the file has the store in it.
      images: [
        shareImage({ title: page.title, description: page.description, path: page.picture ?? page.canonical, locale })
      ]
    },
    // The rest of the card is the Open Graph one's, which every reader of this falls back to.
    twitter: { card: 'summary_large_image' }
  }
}

/** Awaits the locale, so the page has to have called `setRequestLocale`, as every page does first. */
export async function pageMetadata(page: PageMetadata): Promise<Metadata> {
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: page.canonical },
    ...(await sharePreview(page))
  }
}
