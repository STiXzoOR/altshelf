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

/** What a caller asks `next-intl/server` for: a namespace of the request's locale, or of the one it names itself. */
type Asked = string | { locale: string; namespace?: string }

const catalogues = import.meta.glob<Record<string, object>>('../../messages/*.json', { eager: true, import: 'default' })

/** A catalogue over the default one, as `i18n/request.ts` lays it. */
function messagesIn(asked: string): Messages {
  const translated = catalogues[`../../messages/${asked}.json`] ?? {}

  return Object.fromEntries(
    Object.entries(messages).map(([namespace, words]) => [namespace, { ...Object(words), ...translated[namespace] }])
  )
}

export function serverIntl() {
  return {
    setRequestLocale: () => undefined,
    getLocale: async () => locale,
    getMessages: async () => messages,
    getFormats: async () => formats,
    getNow: async () => new Date(),
    getTimeZone: async () => timeZone,
    getTranslations: async (asked?: Asked) => {
      const spoken = typeof asked === 'object' ? asked.locale : locale
      const namespace = typeof asked === 'object' ? asked.namespace : asked

      return createTranslator({
        locale: spoken,
        messages: messagesIn(spoken),
        formats,
        timeZone,
        ...(namespace === undefined ? {} : { namespace })
      })
    },
    getFormatter: async () => createFormatter({ locale, formats, timeZone })
  }
}
