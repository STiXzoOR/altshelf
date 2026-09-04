import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import { FORMATS } from './formats.ts'
import { routing } from './routing.ts'

/** One namespace of the default catalogue, overlaid with whatever the translation actually has. */
type Catalogue = Record<string, Record<string, string>>

function mergeCatalogues(fallback: Catalogue, translated: Catalogue): Catalogue {
  return Object.fromEntries(
    Object.entries(fallback).map((entry) => [entry[0], { ...entry[1], ...translated[entry[0]] }])
  )
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale

  // A partial catalogue falls back to the default rather than showing a key. §18.2.
  const messages =
    locale === routing.defaultLocale
      ? (await import(`../messages/${routing.defaultLocale}.json`)).default
      : {
          ...(await import(`../messages/${routing.defaultLocale}.json`)).default,
          ...mergeCatalogues(
            (await import(`../messages/${routing.defaultLocale}.json`)).default,
            (await import(`../messages/${locale}.json`)).default
          )
        }

  return {
    locale,
    messages,
    formats: FORMATS,
    // Feed dates are instants and the site is read from everywhere, so they are worded in UTC rather than in
    // whichever zone the rendering machine happens to sit in. Without a fixed zone the server and the browser can
    // word the same instant as two different days, which React reports as a markup mismatch.
    timeZone: 'UTC'
  }
})
