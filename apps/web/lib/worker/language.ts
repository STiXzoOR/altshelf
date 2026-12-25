import { localePath, withoutLocale } from '../../i18n/paths.ts'
import { routing } from '../../i18n/routing.ts'

const CACHE = 'language'
const KEY = '/language'

/** Keeps the language that a page says the site has for this reader. A worker is stopped between two questions. */
export async function keepLanguage(language: string): Promise<void> {
  await (await caches.open(CACHE)).put(KEY, new Response(language))
}

/** The language that was told last, or nothing. */
export async function keptLanguage(): Promise<string | undefined> {
  return await (await caches.match(KEY, { cacheName: CACHE }))?.text()
}

/**
 * Where the site sends a reader of this language from an address, as `proxy.ts` does: from one without a language to the
 * one in theirs, and from the default language's own prefix to the address without it. Nothing where it sends them
 * nowhere.
 */
export function addressInTheirLanguage(address: string, language: string | undefined): string | undefined {
  const url = new URL(address)
  const named = routing.locales.find((locale) => locale === url.pathname.split('/')[1])
  const theirs = routing.locales.find((locale) => locale === language)
  if (named === routing.defaultLocale && theirs === named) {
    url.pathname = withoutLocale(url.pathname)
    return url.href
  }
  if (named !== undefined || theirs === undefined || theirs === routing.defaultLocale) {
    return undefined
  }
  url.pathname = localePath(theirs, url.pathname === '/' ? '' : url.pathname)

  return url.href
}
