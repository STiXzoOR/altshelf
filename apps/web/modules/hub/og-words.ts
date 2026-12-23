/**
 * What a publisher's words need before they can be drawn on a share card.
 *
 * The renderer has one font, and it covers Western European letters and little else. In a page the system lends the
 * rest; on a card there is no system, and every other letter would be an empty box.
 */
import { graphemesOf } from '@/i18n/graphemes'

/** How long a title may be before it is cut. Beyond this it takes the room of what is under it. */
const TITLE_LIMIT = 60

/** A title longer than the card can show, cut on a word rather than mid-syllable. */
export function truncate(title: string, limit = TITLE_LIMIT): string {
  if (title.length <= limit) {
    return title
  }
  const cut = title.slice(0, limit)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > limit / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

/** Letters with a stroke through them, which Unicode does not take apart into a letter and a mark. */
const STROKED: Readonly<Record<string, string>> = { đ: 'd', Đ: 'D', ł: 'l', Ł: 'L', ħ: 'h', Ħ: 'H', ı: 'i' }

/** The plain letter under a mark or behind a decorative form, or nothing for a letter of another script. */
const simplified = (grapheme: string): string =>
  (STROKED[grapheme] ?? grapheme).normalize('NFKD').replaceAll(/[^\u0020-\u007E]/g, '')

/** What is left at either end once the word beside it has gone: a dash, a bar, a plus. */
const HANGING = /^[\s|·:»«+–—-]+|[\s|·:»«+–—-]+$/g

/**
 * `text` on one line, without the graphemes in `missing`: each becomes its plain letter, or goes. The answer is empty
 * when no letter and no digit is left, because punctuation on its own is not a name.
 */
export function plain(text: string, missing: ReadonlySet<string>): string {
  const line = text.replaceAll(/\s+/g, ' ').trim()
  const kept = graphemesOf(line)
    .map((grapheme) => (missing.has(grapheme) ? simplified(grapheme) : grapheme))
    .join('')
  if (kept === line) {
    return line
  }
  const tidy = kept.replaceAll(/\s+/g, ' ').replaceAll(HANGING, '')
  return /[\p{L}\p{N}]/u.test(tidy) ? tidy : ''
}
