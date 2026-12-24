/** Letters that are a stroke away from another one, which Unicode does not take apart. */
const STROKED: Readonly<Record<string, string>> = {
  đ: 'd',
  ð: 'd',
  ħ: 'h',
  ı: 'i',
  ł: 'l',
  ø: 'o',
  ŧ: 't',
  æ: 'ae',
  œ: 'oe',
  ß: 'ss'
}

/**
 * A text as a search compares it: without case and without accents, so "radio" finds "Rádio".
 *
 * SQLite's own `lower` knows ASCII alone. `fold` is the same function in a query (`open.ts`), so both sides of a
 * comparison are always folded alike.
 */
export const fold = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .replaceAll(/[đðħıłøŧæœß]/g, (letter) => STROKED[letter] ?? letter)
