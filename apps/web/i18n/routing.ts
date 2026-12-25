import { defineRouting } from 'next-intl/routing'

/**
 * The languages of the site, the default first, each with its own name for itself. Everything else about a language
 * follows from this list: its routes, its share images, its offline page, its place in the sitemap and in the settings.
 * Its words are in `messages/<locale>.json`. Next wants the proxy's matcher written out, and `proxy.test.ts` says what
 * to write there. How to add a language is in `docs/patterns/localisation.md`.
 *
 * `en-GB` rather than `en` because `Intl` takes the order of a date from the locale and not from the options, and the
 * site's copy is British. `pt-BR` because the words are Brazilian. A language's name is not translated, as in the footer
 * of `apps.apple.com`.
 */
export const LANGUAGES = [
  { locale: 'en-GB', name: 'English (UK)' },
  { locale: 'de', name: 'Deutsch' },
  { locale: 'el', name: 'Ελληνικά' },
  { locale: 'es', name: 'Español' },
  { locale: 'fr', name: 'Français' },
  { locale: 'pt-BR', name: 'Português (Brasil)' }
] as const

export type Locale = (typeof LANGUAGES)[number]['locale']

/** The language a reader chose. A year: a preference, not a session, as the store's cookie is. */
export const LOCALE_COOKIE = { name: 'NEXT_LOCALE', maxAge: 60 * 60 * 24 * 365 } as const

export const routing = defineRouting({
  locales: LANGUAGES.map((language) => language.locale),
  defaultLocale: 'en-GB',
  // The default language has no prefix (§18.1).
  localePrefix: 'as-needed',
  // The header would name every language on every page. The sitemap knows which pages have one (`i18n/offered.ts`).
  alternateLinks: false,
  localeCookie: LOCALE_COOKIE
})
