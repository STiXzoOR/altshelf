/** The shelves of Apps, of Games and of a category, and what is counted beside them. */
import type { Listing } from '@altshelf/constants/catalog'
import { catalog, type SearchFilters } from '@altshelf/db/repository/catalog'
import { sources } from '@altshelf/db/repository/sources'
import { CATEGORY_MINIMUM_APPS } from '@/modules/hub/categories'
import type { StoreFilter } from '@/modules/shell/preferences'
import { handle } from '../../database.ts'
import type { CategoryCount, CategoryFront, CategoryScope, Shelf, Stats } from '../../hub-types.ts'
import { toSourceView } from '../../types.ts'
import { instantOf } from '../instant.ts'
import { scopeOf } from '../store-scope.ts'
import { toCatalogListing } from './listings.ts'

/** How many apps a home shelf holds: five columns of three (§19.3's lockup columns). */
export const SHELF_SIZE = 15

/** How many feature cards the featured shelf holds. */
export const FEATURED_SIZE = 6

/**
 * The shelves of the whole catalogue, or of one side of it: Apps is everything but games, and Games only them.
 *
 * Then a shelf for each category with enough apps to fill one, the largest first. A page says how many of them it draws.
 */
export async function shelvesOf(store: StoreFilter, category?: CategoryScope): Promise<readonly Shelf[]> {
  const db = handle()
  const scope = scopeOf(store)
  const now = await instantOf()
  const [featured, recent, popular, categories] = await Promise.all([
    catalog.featured(db, FEATURED_SIZE, category, scope, now),
    catalog.shelf(db, category ?? 'recent', SHELF_SIZE, scope, now),
    catalog.shelf(db, category === undefined ? 'popular' : { ...category, by: 'popular' }, SHELF_SIZE, scope, now),
    // One category alone has none to divide into.
    category !== undefined && 'only' in category ? [] : catalog.categories(db, scope, category)
  ])

  // Read after the counts rather than beside them, because the counts say which shelves exist at all.
  const largest = categories.filter((entry) => entry.count >= CATEGORY_MINIMUM_APPS)
  const byCategory = await Promise.all(
    largest.map((entry) => catalog.shelf(db, { only: entry.category }, SHELF_SIZE, scope, now))
  )

  return [
    { kind: 'featured', listings: featured.map(toCatalogListing) },
    { kind: 'recent', listings: recent.map(toCatalogListing) },
    { kind: 'popular', listings: popular.map(toCatalogListing) },
    ...largest.map((entry, index) => ({
      kind: 'category' as const,
      category: entry.category,
      listings: (byCategory[index] ?? []).map(toCatalogListing)
    }))
  ]
}

/** The emulators in Games, for its shelf there and for the list behind it. */
export async function emulatorsOf(store: StoreFilter, limit: number): Promise<readonly Listing[]> {
  return (await catalog.emulators(handle(), limit, scopeOf(store), await instantOf())).map(toCatalogListing)
}

/** How many of a category's most carried apps its share image chooses from. */
const CATEGORY_FRONT_SIZE = 12

/** How many chart cards a category page's Top sources shelf holds. */
const CATEGORY_SOURCES = 10

/**
 * One category's page, cached with the rest of the catalogue. `null` when the category has nothing in it at all,
 * which is what a wrong address looks like; a category with apps but no screenshots still has a page, without a
 * hero, and a category with nothing the reader's store can install has a page with an empty list — the page says
 * so, rather than answering a 404 to a preference (ADR 0043).
 */
export async function categoryFrontOf(category: string, store: StoreFilter): Promise<CategoryFront | null> {
  const db = handle()
  const scope = scopeOf(store)
  const now = await instantOf()
  const inIt: SearchFilters = { match: 'all', category }
  const [total, featured, popular, top] = await Promise.all([
    catalog.searchTotal(db, '', { ...inIt, ...(scope === undefined ? {} : { kinds: scope.kinds }) }),
    catalog.featured(db, FEATURED_SIZE, { only: category }, scope, now),
    catalog.shelf(db, { only: category, by: 'popular' }, CATEGORY_FRONT_SIZE, scope, now),
    sources.top(db, CATEGORY_SOURCES, category, scope)
  ])
  if (total === 0 && (scope === undefined || (await catalog.searchTotal(db, '', inIt)) === 0)) {
    return null
  }

  return {
    category,
    total,
    featured: featured.map(toCatalogListing),
    popular: popular.map(toCatalogListing),
    sources: top.map(toSourceView)
  }
}

/**
 * The numbers strip, cached under `catalog` like every other read across sources.
 *
 * `lastIndexedAtOf` in `health.ts` stays uncached because the health route must not report the past; a home page may, for
 * an hour, and the indexer invalidates the tag on every run anyway.
 */
export async function statsOf(): Promise<Stats> {
  const stats = await catalog.stats(handle())
  return {
    sources: stats.sources,
    apps: stats.apps,
    lastIndexedAt: stats.lastIndexedAt?.toISOString() ?? null
  }
}

export async function categoriesOf(store: StoreFilter): Promise<readonly CategoryCount[]> {
  return (await catalog.categories(handle(), scopeOf(store))).map((row) => ({ id: row.category, count: row.count }))
}
