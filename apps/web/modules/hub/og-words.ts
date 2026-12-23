/**
 * What a publisher's words need before they can be drawn on a share card.
 *
 * The renderer has two fonts, and they cover the Latin and Cyrillic letters and little else. In a page the system lends
 * the rest; on a card there is no system, and every other letter would be an empty box.
 */
import { graphemesOf } from '@/i18n/graphemes'

/** How long a title may be before it is cut. Beyond this it takes the room of what is under it. */
const TITLE_LIMIT = 60

/** How long any other line may be. No card has room for more, and a feed may send a book. */
const LINE_LIMIT = 300

/** More of a text than any line has room for, so that a book is not read to its end to find that out. */
const READ_LIMIT = 4000

/**
 * What nobody sees: controls, marks that turn the words after them around, spaces of no width, letters that draw nothing
 * and half characters. The joint and the colour of an emoji stay where they follow one.
 */
const INVISIBLE =
  /(?<!\p{Extended_Pictographic}[\uFE0F\p{Emoji_Modifier}]*)[\u200D\uFE0F]|(?![\u200D\uFE0F])[\p{Cc}\p{Cf}\p{Cs}\p{Default_Ignorable_Code_Point}\u2800]/gu

/**
 * A publisher's words on one line, saying what they show. "Safe app exe.png" can be `gnp.exe` with one invisible mark in
 * front, and on a card nobody can select the text to find out.
 */
export function visible(text: string): string {
  return text.slice(0, READ_LIMIT).replaceAll(/\s+/g, ' ').replaceAll(INVISIBLE, '').replaceAll(/ {2,}/g, ' ').trim()
}

/** A title longer than the card can show, cut on a word rather than mid-syllable, and never inside a character. */
export function truncate(title: string, limit = TITLE_LIMIT): string {
  const letters = graphemesOf(title)
  if (letters.length <= limit) {
    return title
  }
  const cut = letters.slice(0, limit).join('')
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > cut.length / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

/** Letters with a stroke through them, which Unicode does not take apart into a letter and a mark. */
const STROKED: Readonly<Record<string, string>> = { đ: 'd', Đ: 'D', ł: 'l', Ł: 'L', ħ: 'h', Ħ: 'H', ı: 'i' }

/** The plain letter under a mark or behind a decorative form, or nothing for a letter of another script. */
const simplified = (grapheme: string): string =>
  (STROKED[grapheme] ?? grapheme).normalize('NFKD').replaceAll(/[^\u0020-\u007E]/g, '')

/** What is left at either end once the word beside it has gone: a dash, a bar, a plus. */
const HANGING = /^[\s|·:»«+–—-]+|[\s|·:»«+–—-]+$/g

const lettersIn = (text: string): number => text.match(/[\p{L}\p{N}]/gu)?.length ?? 0

/**
 * `text` on one line, without the graphemes in `missing`: each becomes its plain letter, or goes. The answer is empty
 * when more letters went than stayed, because what is left of a name is another name ("AR" of "ARで彼女を召喚したら").
 */
export function plain(text: string, missing: ReadonlySet<string>): string {
  const line = truncate(visible(text), LINE_LIMIT)
  const kept = graphemesOf(line)
    .map((grapheme) => (missing.has(grapheme) ? simplified(grapheme) : grapheme))
    .join('')
  if (kept === line) {
    return line
  }
  const letters = lettersIn(kept)
  return letters === 0 || lettersIn(line) > 2 * letters ? '' : kept.replaceAll(/\s+/g, ' ').replaceAll(HANGING, '')
}
