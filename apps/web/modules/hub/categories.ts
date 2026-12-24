import {
  Camera01Icon,
  ClapperboardIcon,
  GameController01Icon,
  GridIcon,
  Leaf01Icon,
  SourceCodeIcon,
  UserGroupIcon,
  Wrench01Icon
} from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { CATEGORIES, type Category } from '@altshelf/core/categories'
import type { CategoryCount } from '@/data/hub-types'
import { GAMES_HREF } from '@/modules/shell/tabs'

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

/** The glyph beside each category in the sidebar's Categories group (§19.6), one per documented category. */
const ICONS: Record<Category, IconSvgElement> = {
  developer: SourceCodeIcon,
  entertainment: ClapperboardIcon,
  games: GameController01Icon,
  lifestyle: Leaf01Icon,
  other: GridIcon,
  'photo-video': Camera01Icon,
  social: UserGroupIcon,
  utilities: Wrench01Icon
}

/** The glyph for a category the catalogue stored, with Other's for one this build has no glyph for. */
export const categoryIcon = (category: string): IconSvgElement => ICONS[category as Category] ?? ICONS.other

/**
 * The colour of each category's tile on the home, as canonical oklch through the tint pair (ADR 0040): the App
 * Store paints its category tiles in a colour each, and these are the hues its tiles use for the nearest category
 * — coral for entertainment and lifestyle, gold for photography, violet for social, orange for utilities, blue for
 * developer tools, green for games — with Other in the key colour, which is AltShelf's own. `tintPair` darkens
 * any of them until white reads, so a tile's words are never a contrast someone has to check.
 */
const TINTS: Record<Category, string | undefined> = {
  developer: 'oklch(0.62 0.16 255)',
  entertainment: 'oklch(0.64 0.2 22)',
  games: 'oklch(0.66 0.17 145)',
  lifestyle: 'oklch(0.68 0.17 35)',
  other: undefined,
  'photo-video': 'oklch(0.74 0.15 75)',
  social: 'oklch(0.6 0.2 290)',
  utilities: 'oklch(0.7 0.17 55)'
}

/** The colour of a listed category's tile, for when its apps published none. */
export const categoryTint = (category: Category): string | undefined => TINTS[category]

/** How many apps a category needs for a row in the sidebar, a chip, a tile or a shelf: a shelf's worth. */
export const CATEGORY_MINIMUM_APPS = 6

const LISTED: readonly string[] = CATEGORIES.filter((category) => category !== 'games')

const isListed = (id: string): id is Category => LISTED.includes(id)

/**
 * The categories worth a way in, the fullest first, for the sidebar and for the chips and tiles of Apps.
 *
 * One with a handful of apps is left out until it has a shelf's worth. So are Games, which is a destination of its own.
 * Other, where the catalogue keeps what it could not place, is the last however many it holds.
 */
export const listedCategories = (categories: readonly CategoryCount[]): readonly Category[] =>
  categories
    .filter((category) => category.count >= CATEGORY_MINIMUM_APPS)
    .map((category) => category.id)
    .filter(isListed)
    .toSorted((a, b) => Number(a === 'other') - Number(b === 'other'))

/** The same with Games at the front, for a page that has the categories and no tab beside them. */
export const withGames = (counts: readonly CategoryCount[], listed: readonly Category[]): readonly Category[] =>
  counts.some((category) => category.id === 'games' && category.count >= CATEGORY_MINIMUM_APPS)
    ? ['games', ...listed]
    : listed

/** Where a category's page is. Games' is the tab's. */
export const categoryHref = (category: string): string =>
  category === 'games' ? GAMES_HREF : `/categories/${encodeURIComponent(category)}`

/** English names for a story, which has no locale. A page uses the `app` namespace through `categoryKey`. */
export const CATEGORY_LABELS: Record<Category, string> = {
  developer: 'Developer Tools',
  entertainment: 'Entertainment',
  games: 'Games',
  lifestyle: 'Lifestyle',
  other: 'Other',
  'photo-video': 'Photo & Video',
  social: 'Social',
  utilities: 'Utilities'
}

/** Every documented category with its glyph and tile colour, in the order the sidebar lists them: Other last. */
export const CATEGORY_ITEMS: readonly { id: Category; icon: IconSvgElement; tint: string | undefined }[] = [
  ...CATEGORIES.filter((category) => category !== 'other'),
  'other' as const
].map((id) => ({ id, icon: ICONS[id], tint: TINTS[id] }))
