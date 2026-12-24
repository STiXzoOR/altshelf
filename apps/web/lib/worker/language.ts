import { localePath } from '../../i18n/paths.ts'
import { routing } from '../../i18n/routing.ts'

const localeIn = (address: string): string | undefined => {
  const first = new URL(address).pathname.split('/')[1]

  return routing.locales.find((locale) => locale === first)
}

/**
 * Where the site sends this reader from an address without a language, as `proxy.ts` does. Nothing where it sends them
 * nowhere.
 *
 * The worker cannot ask the site, and need not guess: the offline page was asked for at such an address when the worker
 * was installed, and came in the language the site has for this reader. A page that is kept without a language says that
 * they have read it in the default one since.
 */
export function addressInTheirLanguage(
  address: string,
  offlinePage: string,
  kept: readonly string[]
): string | undefined {
  const lang = /<html\b[^>]*\slang="([^"]*)"/.exec(offlinePage)?.[1]
  const locale = routing.locales.find((one) => one === lang)
  if (locale === undefined || locale === routing.defaultLocale) {
    return undefined
  }
  if (localeIn(address) !== undefined || kept.some((page) => localeIn(page) === undefined)) {
    return undefined
  }
  const url = new URL(address)
  url.pathname = localePath(locale, url.pathname === '/' ? '' : url.pathname)

  return url.href
}
