import { type Locale, LOCALE_COOKIE, routing } from '@/i18n/routing'

const chosen = (): Locale | undefined =>
  routing.locales.find((locale) => document.cookie.split('; ').includes(`${LOCALE_COOKIE.name}=${locale}`))

/**
 * Writes the language a reader chose again, for its full year. A link writes it with a script (`next-intl`), and Safari
 * ends such a cookie after seven days, so every visit within them has to. A reader who chose none has no cookie, and is
 * given none: their browser says what they read.
 */
export function renewLanguage(): void {
  const locale = chosen()
  if (locale !== undefined) {
    document.cookie = `${LOCALE_COOKIE.name}=${locale}; path=/; max-age=${LOCALE_COOKIE.maxAge}; samesite=lax`
  }
}
