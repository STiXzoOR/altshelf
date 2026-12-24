/**
 * App categories.
 *
 * AltStore documents a small lowercase set. Feeds in the wild also carry capitalised variants, one misspelling, and
 * four categories that are not in the documented set at all — `dylib` (26 apps in the 2026-09-02 corpus), `news`,
 * `music` and `education`. Those become `other`, because the documented set is the contract the interface renders
 * and inventing categories from feed data would let any source add a shelf to the site.
 */

export const CATEGORIES = [
  'developer',
  'entertainment',
  'games',
  'lifestyle',
  'other',
  'photo-video',
  'social',
  'utilities'
] as const

export type Category = (typeof CATEGORIES)[number]

const DOCUMENTED = new Set<string>(CATEGORIES)

/** Spellings observed in the corpus that mean a documented category. */
const SYNONYMS = new Map<string, Category>([
  ['utilites', 'utilities'],
  ['utility', 'utilities'],
  ['photo & video', 'photo-video'],
  ['photo and video', 'photo-video'],
  ['photovideo', 'photo-video'],
  ['photo_video', 'photo-video'],
  ['game', 'games'],
  ['developers', 'developer'],
  ['developer tools', 'developer']
])

/** A documented category, or `other`. Never throws, and never returns something not in `CATEGORIES`. */
export function normalizeCategory(value: unknown): Category {
  if (typeof value !== 'string') {
    return 'other'
  }

  const cleaned = value.trim().toLowerCase()
  if (DOCUMENTED.has(cleaned)) {
    return cleaned as Category
  }

  return SYNONYMS.get(cleaned) ?? 'other'
}
