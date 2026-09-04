import type { Category } from '@altshelf/core/categories'

/**
 * The eight categories, as catalogue keys.
 *
 * `normalizeCategory` returns the documented slug, which is the right thing to store and the wrong thing to show:
 * `photo-video` on screen is an identifier, and constraint 11 keeps identifiers off the screen. Keyed by
 * `Category` so a ninth category added to `@altshelf/core/categories` fails to type-check until it has words.
 */
const KEYS: Record<Category, string> = {
  developer: 'categoryDeveloper',
  entertainment: 'categoryEntertainment',
  games: 'categoryGames',
  lifestyle: 'categoryLifestyle',
  other: 'categoryOther',
  'photo-video': 'categoryPhotoVideo',
  social: 'categorySocial',
  utilities: 'categoryUtilities'
}

/**
 * The key for a category the catalogue stored, whatever it stored.
 *
 * The column is free text — it is whatever the feed said, normalised — so a row can hold a category this build has
 * no words for. It falls back to "Other" rather than rendering the stored slug, because constraint 11 keeps an
 * identifier off the screen even when the data is surprising.
 */
export const categoryKey = (category: string): string => KEYS[category as Category] ?? KEYS.other
