import type { LocalizedBag } from '@/data/types'

/** One string a publisher wrote, and the language they wrote it in when the feed said. */
interface PublisherText {
  text: string
  /** Absent when the feed gave no locale for it, in which case nothing should claim one. */
  locale?: string
}

/**
 * The publisher's words for one field, in the reader's language where the feed has them.
 *
 * `docs/patterns/localisation.md`: prefer the entry matching the request locale, then the same language in another
 * region, then `base` or `en`, which is what the clients themselves do. Whatever is chosen carries the locale it
 * came from, so the element rendering it can say `lang` and a screen reader switches voice rather than reading
 * German aloud in an English one.
 *
 * The plain column is the fallback and carries no locale: the feed said nothing about what language it is in, and
 * guessing would be worse than staying quiet.
 */
export function publisherText(fallback: string | undefined, bag: LocalizedBag, field: string, locale: string) {
  const language = locale.split('-')[0] ?? locale
  const candidates = [locale, language, 'base', 'en']

  for (const candidate of candidates) {
    const text = bag[candidate]?.[field]
    if (text !== undefined && text !== '') {
      return { text, ...(candidate === 'base' ? {} : { locale: candidate }) } satisfies PublisherText
    }
  }

  // Any other locale the feed carries is still the publisher's words, and knowing the language is better than
  // rendering the untagged column.
  for (const entry of Object.entries(bag)) {
    const text = entry[1][field]
    if (text !== undefined && text !== '') {
      return { text, locale: entry[0] } satisfies PublisherText
    }
  }

  return fallback === undefined ? undefined : ({ text: fallback } satisfies PublisherText)
}
