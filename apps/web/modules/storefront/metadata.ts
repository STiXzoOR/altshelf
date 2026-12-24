import type { Metadata } from 'next'
import { getLocale } from 'next-intl/server'
import { isOffered } from '@/i18n/offered'
import { localePath } from '@/i18n/paths'
import { shareImage } from '@/modules/hub/og-address'
import { descriptionText, titleText } from '@/modules/seo/text'

interface Article {
  /** When it was published, as an ISO instant, where its feed says. */
  published: string | undefined
}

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
  /** The page's one address, without a language. */
  canonical: string
  /** The path of the page whose share image this one has, where it is not its own: a list's, for each page of it. */
  picture?: string | undefined
  /** The page is one piece of writing, and not a page of the site. */
  article?: Article | undefined
  /** What the page is about is labelled mature. */
  isMature?: boolean | undefined
  /**
   * Not for a search engine: the results of a search, of which there are as many as there are words, and the further pages
   * of a list in another order, which are the same apps again.
   */
  isLeftOut?: boolean | undefined
}

/**
 * A page in a language that is not whole has the English page's address (`i18n/offered.ts`).
 *
 * The front is `/` and `/de`: a language's own front has no slash after it.
 */
function addressOf(locale: string, path: string): string {
  if (!isOffered(locale)) {
    return path
  }

  return localePath(locale, path === '/' ? '' : path) || '/'
}

/** The half a chat or a feed reads, for a page whose title and description are the site's own. */
async function sharePreview(page: PageMetadata): Promise<Pick<Metadata, 'openGraph' | 'twitter'>> {
  const locale = await getLocale()
  const title = titleText(page.title)
  const description = descriptionText(page.description)

  return {
    openGraph: {
      ...(page.article === undefined
        ? { type: 'website' as const }
        : {
            type: 'article' as const,
            ...(page.article.published === undefined ? {} : { publishedTime: page.article.published })
          }),
      siteName: 'AltShelf',
      title,
      description,
      url: addressOf(locale, page.canonical),
      // Named here, because the address Next would write for the file has the store in it.
      images: [shareImage({ title, description, path: page.picture ?? page.canonical, locale })]
    },
    // The rest of the card is the Open Graph one's, which every reader of this falls back to.
    twitter: { card: 'summary_large_image' }
  }
}

/**
 * Awaits the locale, so the page has to have called `setRequestLocale`, as every page does first.
 *
 * A mature page may be found, and says what it is: Google then shows it to nobody whose SafeSearch is on, and does not
 * take the whole site for one of its kind. `adult` is the word its guidance gives.
 */
export async function pageMetadata(page: PageMetadata): Promise<Metadata> {
  return {
    title: titleText(page.title),
    description: descriptionText(page.description),
    ...(page.isLeftOut === true
      ? { robots: { index: false, follow: true } }
      : { alternates: { canonical: addressOf(await getLocale(), page.canonical) } }),
    ...(page.isMature === true ? { other: { rating: 'adult' } } : {}),
    ...(await sharePreview(page))
  }
}
