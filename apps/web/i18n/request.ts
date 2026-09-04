import { hasLocale } from 'next-intl'
import { getRequestConfig } from 'next-intl/server'
import { routing } from './routing.ts'

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
    // Declared here so 'short' means one thing on every page rather than being re-specified at each call site.
    formats: {
      dateTime: {
        short: { day: 'numeric', month: 'long', year: 'numeric' }
      },
      number: {
        // A download size beside a Get button, not a figure anyone checks. `size` is what `formatSize` reaches for
        // below a gigabyte and `sizeLarge` above it; the choice is in `i18n/size.ts` because it is a judgement
        // about readability rather than a format.
        size: { style: 'unit', unit: 'megabyte', unitDisplay: 'short', maximumFractionDigits: 0 },
        sizeLarge: { style: 'unit', unit: 'gigabyte', unitDisplay: 'short', maximumFractionDigits: 1 },
        compact: { notation: 'compact' }
      }
    }
  }
})
