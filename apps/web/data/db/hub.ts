/**
 * The hub's reads, under their cache tags.
 *
 * Every one of these is tagged `catalog` except a canonical app, which carries its own tag and one per carrying
 * source, and search, which is not cached at all — §7.2's table. A query string is not a tag, and a cached search
 * goes stale for one visitor and never for anyone else.
 */
import { cacheLife, cacheTag } from 'next/cache'
import type { CarrierView, Listing, SourceView } from '@altshelf/constants/catalog'
import type { Kind } from '@altshelf/core/kinds'
import { apps } from '@altshelf/db/repository/apps'
import { catalog, type SearchFilters } from '@altshelf/db/repository/catalog'
import { news } from '@altshelf/db/repository/news'
import { sources } from '@altshelf/db/repository/sources'
import { versions } from '@altshelf/db/repository/versions'
import type { CatalogRow } from '@altshelf/db/schema/catalog'
import { TRUST_RANK } from '@altshelf/db/schema/enums'
import type { StoreFilter } from '@/modules/shell/preferences'
import { handle } from '../database.ts'
import {
  type CanonicalApp,
  type CategoryCount,
  type CategoryFront,
  DIRECTORY_PAGE_SIZE,
  type DirectoryPage,
  type DirectoryQuery,
  type HubNewsItem,
  type SearchQuery,
  type SearchResult,
  type Shelf,
  type Stats
} from '../hub-types.ts'
import {
  asScreenshots,
  toAppDetail,
  toListing,
  toNewsItem,
  toSourceView,
  toVersionView,
  type VersionView
} from '../types.ts'
import { scopeOf } from './store-scope.ts'

/** How many apps a home shelf holds: five columns of three (§19.3's lockup columns). */
const SHELF_SIZE = 15

/** How many feature cards the featured shelf holds. */
const FEATURED_SIZE = 12

/** How many category shelves the home carries, and how many apps a category needs to earn one — a column of three. */
const CATEGORY_SHELVES = 3
const CATEGORY_SHELF_MIN = 3

/** How many results one page of a search returns when the caller does not say. */
// Twenty-four rather than fifty: a page of the Apps tab is a page of raw feed icons from hosts the optimiser
// cannot reach, and fifty of them weighed five megabytes on the preview (§7.10).
const SEARCH_PAGE_SIZE = 24

/** `pal` and `ipa` are the whole set; anything else in the column was written by a schema that has moved on. */
const asKinds = (values: readonly string[]): readonly Kind[] =>
  values.filter((value): value is Kind => value === 'pal' || value === 'ipa')

/**
 * A catalogue row as a row on a shelf.
 *
 * Deliberately thinner than a source's listing: the catalogue keeps one row per bundle id and holds no subtitle,
 * developer or screenshots, because those belong to whichever source's listing is canonical. A shelf shows an
 * icon and a name, so this is everything a shelf needs and nothing it does not.
 */
const toCatalogListing = (row: CatalogRow): Listing => ({
  app: {
    bundleId: row.bundleId,
    name: row.name,
    ...(row.subtitle === null ? {} : { subtitle: row.subtitle }),
    ...(row.developer === null ? {} : { developer: row.developer }),
    ...(row.iconUrl === null ? {} : { iconUrl: row.iconUrl }),
    ...(row.category === null ? {} : { category: row.category }),
    ...(row.tint === null ? {} : { tint: row.tint }),
    // The union of the carrying sources' flags is already on the row, so a shelf and a search result blur the
    // same artwork a source page does without either of them asking a second question. §9.
    ...(row.flags.includes('nsfw') ? { sensitive: true } : {}),
    screenshots: asScreenshots(row.screenshots)
  },
  kinds: asKinds(row.kinds)
})

export async function shelvesOf(store: StoreFilter): Promise<readonly Shelf[]> {
  'use cache'
  cacheTag('catalog')
  cacheLife('hours')

  const db = handle()
  const scope = scopeOf(store)
  const [featured, recent, popular, categories] = await Promise.all([
    catalog.featured(db, FEATURED_SIZE, undefined, scope),
    catalog.shelf(db, 'recent', SHELF_SIZE, scope),
    catalog.shelf(db, 'popular', SHELF_SIZE, scope),
    catalog.categories(db, scope)
  ])

  // The largest categories, each with enough in it for a column of three; `categories` already answers largest
  // first. Read after the counts rather than beside them, because the counts say which shelves exist at all.
  const largest = categories.filter((entry) => entry.count >= CATEGORY_SHELF_MIN).slice(0, CATEGORY_SHELVES)
  const byCategory = await Promise.all(
    largest.map((entry) => catalog.shelf(db, { category: entry.category }, SHELF_SIZE, scope))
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

/** How many lockups each of a category page's shelves holds: four columns of three at 1440, as the front's. */
const CATEGORY_FRONT_SIZE = 12

/** How many chart cards a category page's Top sources shelf holds. */
const CATEGORY_SOURCES = 10

/**
 * One category's page, cached with the rest of the catalogue. `null` when the category has nothing in it at all,
 * which is what a wrong address looks like; a category with apps but no screenshots still has a page, without a
 * hero, and a category with nothing the reader's store can install has a page with empty shelves — the page says
 * so, rather than answering a 404 to a preference (ADR 0043).
 */
export async function categoryFrontOf(category: string, store: StoreFilter): Promise<CategoryFront | null> {
  'use cache'
  cacheTag('catalog')
  cacheLife('hours')

  const db = handle()
  const scope = scopeOf(store)
  const [featured, recent, popular, top] = await Promise.all([
    catalog.featured(db, FEATURED_SIZE, category, scope),
    catalog.shelf(db, { category }, CATEGORY_FRONT_SIZE, scope),
    catalog.shelf(db, { category, by: 'popular' }, CATEGORY_FRONT_SIZE, scope),
    sources.top(db, CATEGORY_SOURCES, category, scope)
  ])
  if (recent.length === 0 && (scope === undefined || (await catalog.shelf(db, { category }, 1)).length === 0)) {
    return null
  }

  return {
    category,
    featured: featured.map(toCatalogListing),
    recent: recent.map(toCatalogListing),
    popular: popular.map(toCatalogListing),
    sources: top.map(toSourceView)
  }
}

export async function topSourcesOf(limit: number, store: StoreFilter): Promise<readonly SourceView[]> {
  'use cache'
  cacheTag('catalog')
  cacheLife('hours')

  return (await sources.top(handle(), limit, undefined, scopeOf(store))).map(toSourceView)
}

/**
 * The numbers strip, cached under `catalog` like every other read across sources.
 *
 * `lastIndexedAtOf` below stays uncached because the health route must not report the past; a home page may, for
 * an hour, and the indexer invalidates the tag on every run anyway.
 */
export async function statsOf(): Promise<Stats> {
  'use cache'
  cacheTag('catalog')
  // Minutes rather than hours: the front says how long ago the catalogue was updated, and that is read against
  // the instant these were counted.
  cacheLife('minutes')

  const stats = await catalog.stats(handle())
  return {
    sources: stats.sources,
    apps: stats.apps,
    lastIndexedAt: stats.lastIndexedAt?.toISOString() ?? null,
    readAt: new Date().toISOString()
  }
}

export async function categoriesOf(store: StoreFilter): Promise<readonly CategoryCount[]> {
  'use cache'
  cacheTag('catalog')
  cacheLife('hours')

  return (await catalog.categories(handle(), scopeOf(store))).map((row) => ({ id: row.category, count: row.count }))
}

export async function directoryOf(query: DirectoryQuery, store: StoreFilter): Promise<DirectoryPage> {
  'use cache'
  cacheTag('catalog')
  cacheLife('hours')

  const db = handle()
  const scope = scopeOf(store)
  const filter = {
    ...(query.trust === undefined ? {} : { trust: query.trust }),
    ...(scope === undefined ? {} : { kinds: scope.kinds })
  }
  const [rows, total] = await Promise.all([
    sources.directory(db, {
      ...filter,
      limit: DIRECTORY_PAGE_SIZE,
      offset: Math.max(0, query.page - 1) * DIRECTORY_PAGE_SIZE
    }),
    sources.directoryTotal(db, filter)
  ])

  return { sources: rows.map(toSourceView), total }
}

export async function canonicalAppOf(bundleId: string): Promise<CanonicalApp | null> {
  'use cache'
  cacheTag(`app:${bundleId}`)
  cacheLife('hours')

  const db = handle()
  const entry = await catalog.byBundleId(db, bundleId)
  if (entry === undefined) {
    return null
  }

  const carriers = await catalog.carriers(db, bundleId)
  // One tag per carrying source, so a feed that replaced everything rebuilds this page too. Declared after the
  // read because the carriers are what say which sources they are.
  for (const carrier of carriers) {
    cacheTag(`source:${carrier.source.slug}`)
  }

  const canonical = carriers.find((carrier) => carrier.canonical) ?? carriers[0]
  if (canonical === undefined) {
    // Every source carrying it is blocked, which makes the app invisible rather than partly visible.
    return null
  }

  const row = await apps.byBundleId(db, canonical.source.id, bundleId)
  if (row === undefined) {
    // The catalogue row outlived the listing it was built from, which a recompute will correct. Falling back to
    // the catalogue's own thin view is better than a 404 on an app that exists.
    return {
      listing: toCatalogListing(entry),
      localized: {},
      screenshots: [],
      flags: entry.flags,
      carriers: carriers.map((carrier) => toCarrierView(carrier, bundleId))
    }
  }

  const detail = toAppDetail(row, await versions.forApp(db, canonical.source.id, bundleId))
  const sensitive = entry.flags.includes('nsfw')

  return {
    listing: sensitive ? { ...detail.listing, app: { ...detail.listing.app, sensitive } } : detail.listing,
    ...(detail.description === undefined ? {} : { description: detail.description }),
    ...(detail.tint === undefined ? {} : { tint: detail.tint }),
    ...(detail.latest === undefined ? {} : { latest: detail.latest }),
    localized: detail.localized,
    screenshots: detail.screenshots,
    flags: entry.flags,
    carriers: carriers.map((carrier) => toCarrierView(carrier, bundleId))
  }
}

/**
 * One carrier, as the available-from list shows it.
 *
 * `installHref` goes to that source's own page for the app rather than to a download: AltShelf hosts nothing, and
 * the install itself is the publisher's page and the reader's client.
 */
const toCarrierView = (
  carrier: Awaited<ReturnType<typeof catalog.carriers>>[number],
  bundleId: string
): CarrierView => ({
  source: toSourceView(carrier.source),
  ...(carrier.version === null ? {} : { version: carrier.version }),
  canonical: carrier.canonical,
  installHref: `/sources/${carrier.source.slug}/apps/${encodeURIComponent(bundleId)}`,
  feedUrl: carrier.source.url
})

export async function versionsOf(bundleId: string): Promise<readonly VersionView[]> {
  'use cache'
  cacheTag(`app:${bundleId}`)
  cacheLife('hours')

  const db = handle()
  const entry = await catalog.byBundleId(db, bundleId)
  if (entry === undefined) {
    return []
  }

  const source = await sources.byId(db, entry.canonicalSourceId)
  if (source === undefined) {
    return []
  }
  cacheTag(`source:${source.slug}`)

  return (await versions.forApp(db, source.id, bundleId)).map(toVersionView)
}

export async function newsOf(limit: number, store: StoreFilter): Promise<readonly HubNewsItem[]> {
  'use cache'
  cacheTag('catalog')
  cacheLife('hours')

  const rows = await news.recent(handle(), limit, scopeOf(store))

  return rows.flatMap((row) => {
    const item = toNewsItem(row)
    // A source no run has reached has no name of its own yet. Its slug is permanent and readable, which is more
    // than a blank byline offers.
    return item === null
      ? []
      : [
          {
            ...item,
            sourceSlug: row.sourceSlug,
            sourceName: row.sourceName ?? row.sourceSlug,
            source: toSourceView(row.source),
            ...(row.app === null ? {} : { listing: toListing(row.app) })
          }
        ]
  })
}

/**
 * Every bundle id the catalogue holds, for the sitemap.
 *
 * Tagged `catalog` like every other read across sources: a new app should appear in the sitemap on the run that
 * indexed it rather than an hour later.
 */
export async function bundleIdsOf(limit: number): Promise<readonly string[]> {
  'use cache'
  cacheTag('catalog')
  cacheLife('hours')

  return catalog.bundleIds(handle(), limit)
}

/**
 * When a run last read any feed successfully.
 *
 * Uncached, like search and for the same kind of reason: a health check served from a cache reports the past,
 * which is the one thing a health check must not do.
 */
export async function lastIndexedAtOf(): Promise<string | null> {
  return (await sources.lastIndexedAt(handle()))?.toISOString() ?? null
}

/** Which kinds a store can install, so a filter by client is a filter by what it can actually offer. */
const KINDS_PER_STORE: Record<string, readonly Kind[]> = { pal: ['pal'], classic: ['ipa'], sidestore: ['ipa'] }

/**
 * A search, uncached.
 *
 * No `use cache` and no tag: §7.2's table makes this the one uncached read on the site, because a query string is
 * not a tag. The route handler in front of it sets the edge cache header instead.
 */
export async function searchOf(query: SearchQuery): Promise<SearchResult> {
  const db = handle()
  const limit = query.limit ?? SEARCH_PAGE_SIZE
  const offset = query.offset ?? 0

  const source = query.source === undefined ? undefined : await sources.bySlug(db, query.source)
  if (query.source !== undefined && source === undefined) {
    // A slug nobody publishes under matches nothing, which is honest; falling through would ignore the filter.
    return { listings: [], total: 0, nextOffset: null }
  }

  const filters: SearchFilters = {
    ...(query.category === undefined ? {} : { category: query.category }),
    ...(query.trust === undefined ? {} : { maxTrustRank: TRUST_RANK[query.trust] ?? 3 }),
    ...(query.store === undefined ? {} : { kinds: KINDS_PER_STORE[query.store] ?? [] }),
    ...(source === undefined ? {} : { sourceId: source.id }),
    ...(query.flags === undefined || query.flags.length === 0 ? {} : { flags: query.flags }),
    ...(query.sort === undefined ? {} : { sort: query.sort }),
    limit,
    offset
  }

  const page = await catalog.searchPage(db, query.q, filters)

  return {
    listings: page.rows.map(toCatalogListing),
    total: page.total,
    nextOffset: offset + page.rows.length < page.total ? offset + page.rows.length : null
  }
}
