import { withoutLocale } from '@/i18n/paths'
import { type Locale, LOCALE_COOKIE, routing } from '@/i18n/routing'
import { readRecord, writeRecord } from '@/modules/shell/record'

/**
 * The language a reader chose, held twice in the browser, as their store is (`store-memory.ts`). A reader who chose none
 * has neither: their browser says what they read.
 */
const RECORD = 'altshelf-language'

const localeOf = (value: string | null | undefined): Locale | undefined =>
  routing.locales.find((locale) => locale === value)

const named = (): Locale | undefined =>
  routing.locales.find((locale) => document.cookie.split('; ').includes(`${LOCALE_COOKIE.name}=${locale}`))

function writeCookie(locale: Locale): void {
  document.cookie = `${LOCALE_COOKIE.name}=${locale}; path=/; max-age=${LOCALE_COOKIE.maxAge}; samesite=lax`
}

/** The cookie leads, because the site has read it. */
export const chosenLanguage = (): Locale | undefined => named() ?? localeOf(readRecord(RECORD))

/** Records what a link has just written to the cookie (`next-intl`), for a reader who leaves and is long away. */
export function recordLanguage(): void {
  const locale = named()
  if (locale !== undefined) {
    writeRecord(RECORD, locale)
  }
}

/**
 * Makes the cookie and the record agree, once for each visit. Answers the language only where its cookie had ended: the
 * site has then answered this visit without it.
 */
export function settleLanguage(): Locale | undefined {
  const locale = chosenLanguage()
  if (locale === undefined) {
    return undefined
  }
  const hadEnded = named() === undefined
  // Again, for its full age.
  writeCookie(locale)
  if (named() !== locale) {
    // Cookies are refused, and the site can only answer for the browser's language.
    writeRecord(RECORD, null)
    return undefined
  }
  writeRecord(RECORD, locale)

  return hadEnded ? locale : undefined
}

/**
 * Whether the site chose the language of the page this visit began with: its address says none, or it was led there from
 * one that says none. Any other is what the reader asked for, by a link somebody sent.
 */
export function wasLedHere(): boolean {
  const pathname = window.location.pathname
  const [arrival] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  // Safari's newer count is always none, and its older one is right (WebKit 26, measured).
  const older = (performance as { navigation?: { redirectCount: number } }).navigation
  const redirects = Math.max(arrival?.redirectCount ?? 0, older?.redirectCount ?? 0)

  return withoutLocale(pathname) === pathname || redirects > 0
}
