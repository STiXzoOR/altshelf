import { defineRouting } from 'next-intl/routing'

/**
 * The locales this deployment serves, default first.
 *
 * `en-GB` rather than `en` because `Intl` takes the order of a date from the locale and not from the options, and
 * the site's copy is British. The prefix is hidden (§18.1), so this string never appears in a URL — only in `lang`,
 * in `hreflang` and in the catalogue's filename, which is where it is correct.
 *
 * `de` is deliberately partial — the navigation and the notice classes and nothing else. §18.2 says a partial
 * translation is not an error, and §18.5 wants one non-default locale in the matrix "to prove the prefix, the
 * negotiation and the fallback"; a complete German catalogue written by a non-speaker would be worse than none.
 *
 * A further locale arrives as a pull request from someone who speaks the language: add it here and add its
 * catalogue.
 */
export const routing = defineRouting({
  locales: ['en-GB', 'de'],
  defaultLocale: 'en-GB',
  localePrefix: 'as-needed',
  // The header would name every language, whole or not. The sitemap names the ones in `i18n/offered.ts`.
  alternateLinks: false
})

export type Locale = (typeof routing.locales)[number]
