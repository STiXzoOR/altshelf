import { STORE_FILTERS } from '../modules/shell/preferences.ts'
import { routing } from './routing.ts'

/**
 * A path with the locale's prefix, for the one place `Link` cannot own it: a form's `action`.
 *
 * `routing` hides the default locale's prefix (§18.1) and shows every other one, and this says the same thing in
 * a string. It is deliberately the only hand-built prefix in the app; every `href` goes through `Link`.
 */
export function localePath(locale: string, path: string): string {
  return locale === routing.defaultLocale ? path : `/${locale}${path}`
}

/** The folder of the pages a crawler is led to (ADR 0052), which no address names. */
export const CRAWLED = 'crawled'

/**
 * The path as the reader has it, out of the one the server renders at.
 *
 * The store is a segment only the server sees (ADR 0048). A link or a comparison made from it would put the store in the
 * markup, and disagree with the browser, which reads its own address.
 */
export function readerPath(path: string): string {
  const [, first, ...rest] = path.split('/')
  if (!STORE_FILTERS.some((store) => store === first)) {
    return path
  }

  return `/${(rest[0] === CRAWLED ? rest.slice(1) : rest).join('/')}`
}

/** An address's path without its language, for the router, which adds the reader's own whatever is there already. */
export function withoutLocale(path: string): string {
  const [, first, ...rest] = path.split('/')

  return routing.locales.some((locale) => locale === first) ? `/${rest.join('/')}` : path
}
