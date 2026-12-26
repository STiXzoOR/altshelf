import type { MetadataRoute } from 'next'
import { PUBLISHERS_FOLDERS } from '@/i18n/offered'
import { routing } from '@/i18n/routing'
import { siteUrl } from '@/lib/site'

/**
 * Whoever shows people the page itself: the search engines, and what draws a preview where a link is shared. A preview
 * is in the language of the link, with its picture, and a search engine has to read a translated page to learn that the
 * English one stands for it.
 */
const SHOWS_PEOPLE = [
  'Googlebot',
  'Bingbot',
  'Applebot',
  'DuckDuckBot',
  'Twitterbot',
  'facebookexternalhit',
  'LinkedInBot',
  'Slackbot',
  'Discordbot',
  'TelegramBot',
  'WhatsApp',
  'redditbot',
  'Pinterestbot'
]

/** It answers the same facts as JSON, and a crawler reading both spends its time twice on one set of content. */
const API = '/api/'

/**
 * A publisher's pages in another language, which are the same text between other buttons (ADR 0050). There are 135,000 of
 * them. On 25 December 2026 one crawler read most of them in an evening, and rendering and keeping them was the bill.
 */
const TRANSLATED = routing.locales
  .filter((locale) => locale !== routing.defaultLocale)
  .flatMap((locale) => PUBLISHERS_FOLDERS.map((folder) => `/${locale}/${folder}/`))

/** Each is drawn when it is first asked for, out of icons that are resized for it. */
const SHARE_IMAGES = '/*opengraph-image'

/**
 * What a crawler may read: every page, once. The catalogue is the point, and each page of it is meant to be found (ADR
 * 0052).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: SHOWS_PEOPLE, allow: '/', disallow: API },
      { userAgent: '*', allow: '/', disallow: [API, SHARE_IMAGES, ...TRANSLATED] }
    ],
    sitemap: siteUrl('/sitemap.xml')
  }
}
