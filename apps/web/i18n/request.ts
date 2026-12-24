import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import { type Catalogue, mergeCatalogues } from './catalogue.ts'
import { FORMATS } from './formats.ts'
import { routing } from './routing.ts'

interface CatalogueModule {
  default: Catalogue
}

async function catalogueOf(locale: string): Promise<Catalogue> {
  const written = (await import(`../messages/${locale}.json`)) as CatalogueModule
  return written.default
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale

  // A partial catalogue falls back to the default rather than showing a key. §18.2.
  const messages =
    locale === routing.defaultLocale
      ? await catalogueOf(routing.defaultLocale)
      : mergeCatalogues(await catalogueOf(routing.defaultLocale), await catalogueOf(locale))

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
