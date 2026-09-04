import { createFormatter, createTranslator, type Formats, type Messages } from 'next-intl'
import { FORMATS } from '../../i18n/formats.ts'
import { type Locale, routing } from '../../i18n/routing.ts'
import catalogue from '../../messages/en-GB.json' with { type: 'json' }

/**
 * The request-scoped half of `next-intl`, outside a request.
 *
 * `next-intl/server` resolves to a stub that throws unless the bundler sets the `react-server` condition, which
 * Vitest cannot do without also resolving React itself as a server build and losing Testing Library. What a test
 * needs from it is a translator and a formatter, and `createTranslator` and `createFormatter` are the same ones
 * the server entry builds — over the real catalogue and the real formats, so a page that reads a key that is not
 * there still fails.
 *
 * The only thing faked is the request scope.
 */
export const messages: Messages = catalogue
export const formats: Formats = FORMATS
export const locale: Locale = routing.defaultLocale

/** The same fixed zone `i18n/request.ts` declares, so a test words an instant as the page will. */
export const timeZone = 'UTC'

export function serverIntl() {
  return {
    setRequestLocale: () => undefined,
    getLocale: async () => locale,
    getMessages: async () => messages,
    getFormats: async () => formats,
    getNow: async () => new Date(),
    getTimeZone: async () => timeZone,
    getTranslations: async (namespace?: string) =>
      createTranslator({ locale, messages, formats, timeZone, ...(namespace === undefined ? {} : { namespace }) }),
    getFormatter: async () => createFormatter({ locale, formats, timeZone })
  }
}
