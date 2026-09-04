import type { Category } from '@altshelf/core/categories'

/**
 * The eight categories, as catalogue keys.
 *
 * `normalizeCategory` returns the documented slug, which is the right thing to store and the wrong thing to show:
 * `photo-video` on screen is an identifier, and constraint 11 keeps identifiers off the screen. Keyed by
 * `Category` so a ninth category added to `@altshelf/core/categories` fails to type-check until it has words.
 */
export const CATEGORY_KEYS: Record<Category, string> = {
  developer: 'categoryDeveloper',
  entertainment: 'categoryEntertainment',
  games: 'categoryGames',
  lifestyle: 'categoryLifestyle',
  other: 'categoryOther',
  'photo-video': 'categoryPhotoVideo',
  social: 'categorySocial',
  utilities: 'categoryUtilities'
}
