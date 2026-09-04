import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import { FORMATS } from './formats.ts'
import { routing } from './routing.ts'

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
    formats: FORMATS,
    // Feed dates are instants and the site is read from everywhere, so they are worded in UTC rather than in
    // whichever zone the rendering machine happens to sit in. Without a fixed zone the server and the browser can
    // word the same instant as two different days, which React reports as a markup mismatch.
    timeZone: 'UTC'
  }
})
