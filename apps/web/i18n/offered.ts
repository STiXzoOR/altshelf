import { localePath } from './paths.ts'
import { type Locale, routing } from './routing.ts'

/**
 * The addresses a search engine is given for a page (ADR 0050).
 *
 * A page whose words are the site's own is another page in every language, and has an address in each. An app, its
 * versions, a source and a story are their publisher's words, which nobody translates: in another language they are the
 * same text between other buttons. The English address stands for all of them, and the sitemap names no other.
 */
const OF_A_PUBLISHER = /^\/(?:apps|sources|news)\/./

const inLanguage = (locale: string, path: string): string => localePath(locale, path === '/' ? '' : path) || '/'

/** Every address of a page, by its language. `path` has no language in it. */
export function addressesOf(path: string): Partial<Record<Locale, string>> {
  const locales = OF_A_PUBLISHER.test(path) ? [routing.defaultLocale] : routing.locales

  return Object.fromEntries(locales.map((locale) => [locale, inLanguage(locale, path)]))
}

/** The address that stands for a page read in a language: its own there, or the English one. */
export const addressIn = (locale: string, path: string): string =>
  OF_A_PUBLISHER.test(path) ? path : inLanguage(locale, path)
