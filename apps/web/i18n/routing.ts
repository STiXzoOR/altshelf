import { defineRouting } from 'next-intl/routing'

/**
 * The locales this deployment serves, default first.
 *
 * `en-GB` rather than `en` because `Intl` takes the order of a date from the locale and not from the options, and
 * the site's copy is British. The prefix is hidden (§18.1), so this string never appears in a URL — only in `lang`,
 * in `hreflang` and in the catalogue's filename, which is where it is correct.
 *
 * A second locale arrives as a pull request from someone who speaks the language: add it here and add its
 * catalogue. A partial translation is not an error (§18.2).
 */
export const routing = defineRouting({
  locales: ['en-GB'],
  defaultLocale: 'en-GB',
  localePrefix: 'as-needed'
})

export type Locale = (typeof routing.locales)[number]
