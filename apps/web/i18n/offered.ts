/**
 * The languages a search engine is told about, which are the ones whose catalogue is whole.
 *
 * A page in part of a language is that page in English with other buttons. While it is, its address is the English page's
 * and nothing announces it; the reader's own switch still leads there. The day a catalogue has every word, its pages have
 * addresses of their own and the sitemap names them, with nothing to change here.
 *
 * Only the server reads this: it holds every catalogue. The build has compiled them, so they are modules by then and not
 * the JSON that an import attribute would promise. A word that is missing is empty in either form.
 */
import german from '../messages/de.json'
import english from '../messages/en-GB.json'
import { type Locale, routing } from './routing.ts'

type Catalogue = Readonly<Record<string, Readonly<Record<string, string>>>>

const CATALOGUES: Readonly<Record<Locale, Catalogue>> = { 'en-GB': english, de: german }

/** Whether a translation has every word of the default. */
export const isComplete = (source: Catalogue, translation: Catalogue): boolean =>
  Object.entries(source).every(([namespace, words]) =>
    Object.keys(words).every((key) => (translation[namespace]?.[key] ?? '') !== '')
  )

export const OFFERED_LOCALES: readonly Locale[] = routing.locales.filter((locale) =>
  isComplete(CATALOGUES[routing.defaultLocale], CATALOGUES[locale])
)

export const isOffered = (locale: string): boolean => OFFERED_LOCALES.some((offered) => offered === locale)
