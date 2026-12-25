import { routing } from '../i18n/routing.ts'

const pathIn = (locale: string): string => (locale === routing.defaultLocale ? '/offline' : `/${locale}/offline`)

/** The page that stands in for one a reader never opened, in every language. The service worker keeps them all. */
export const OFFLINE_PATHS: readonly string[] = routing.locales.map(pathIn)

/** The one of them in the language of an address, or else in the reader's own. */
export function offlinePathFor(pathname: string, language?: string): string {
  const first = pathname.split('/')[1]

  const named = routing.locales.find((locale) => locale === first)

  return pathIn(named ?? routing.locales.find((locale) => locale === language) ?? routing.defaultLocale)
}
