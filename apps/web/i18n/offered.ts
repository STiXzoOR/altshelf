import { localePath } from './paths.ts'
import { type Locale, routing } from './routing.ts'

/**
 * The addresses a search engine is given for a page (ADR 0050).
 *
 * A page whose words are the site's own is another page in every language, and has an address in each. An app, its
 * versions, a source and a story are their publisher's words, which nobody translates: in another language they are the
 * same text between other buttons. The English address stands for all of them, and the sitemap names no other.
 */
export const PUBLISHERS_FOLDERS = ['apps', 'sources', 'news'] as const

const OF_A_PUBLISHER = new RegExp(`^/(?:${PUBLISHERS_FOLDERS.join('|')})/.`)

/** Whether a page's words are a publisher's. */
export const isPublishers = (path: string): boolean => OF_A_PUBLISHER.test(path)

/** A page's own address in a language, whether or not a search engine is given it. */
export const inLanguage = (locale: string, path: string): string => localePath(locale, path === '/' ? '' : path) || '/'

/** Every address of a page, by its language. `path` has no language in it. */
export function addressesOf(path: string): Partial<Record<Locale, string>> {
  const locales = isPublishers(path) ? [routing.defaultLocale] : routing.locales

  return Object.fromEntries(locales.map((locale) => [locale, inLanguage(locale, path)]))
}

/**
 * What each of a page's addresses says of all of them, itself included, or a search engine believes none. `x-default` is
 * the one that sends a reader on to their own language. Nothing for a page with one address.
 */
export function alternatesOf(path: string): Readonly<Record<string, string>> | undefined {
  return isPublishers(path) ? undefined : { ...addressesOf(path), 'x-default': path }
}

/** The address that stands for a page read in a language: its own there, or the English one. */
export const addressIn = (locale: string, path: string): string =>
  isPublishers(path) ? path : inLanguage(locale, path)
