/**
 * The hub's reads, under their cache tags.
 *
 * Every one of these is tagged `catalog` except a canonical app, which carries its own tag and one per carrying
 * source, and search, which is not cached at all — §7.2's table. A query string is not a tag, and a cached search
 * goes stale for one visitor and never for anyone else.
 */
import type { CarrierView, Listing, SourceView } from '@altshelf/constants/catalog'
import { kindsFor, STORE_IDS } from '@altshelf/constants/stores'
import type { Kind } from '@altshelf/core/kinds'
import { apps } from '@altshelf/db/repository/apps'
import { catalog, type SearchFilters } from '@altshelf/db/repository/catalog'
import { catalogLabels } from '@altshelf/db/repository/listing-labels'
import { news, type NewsWithSource, type RecentOptions } from '@altshelf/db/repository/news'
import { isSameToReader } from '@altshelf/db/repository/source-name'
import { sources } from '@altshelf/db/repository/sources'
import { type AppCandidate, type FeatureCandidate, type ListedCopy, today } from '@altshelf/db/repository/today'
import { versions } from '@altshelf/db/repository/versions'
import { inTiers, inTurns } from '@altshelf/db/repository/vouched'
import type { AppRow } from '@altshelf/db/schema/apps'
import type { CatalogRow } from '@altshelf/db/schema/catalog'
import { TRUST_RANK } from '@altshelf/db/schema/enums'
import type { SourceRow } from '@altshelf/db/schema/sources'
import { pickDaily, pickDailyApart } from '@/lib/daily'
import { CATEGORY_MINIMUM_APPS } from '@/modules/hub/categories'
import { reasonOf } from '@/modules/hub/health-reasons'
import type { StoreFilter } from '@/modules/shell/preferences'
import { canTakeCopy, isCopyEnough, isForStore, resolvedApp, resolvedSource } from '@/modules/storefront/get-links'
import { handle } from '../database.ts'
import {
  type CanonicalApp,
  type CatalogPart,
  type CategoryCount,
  type CategoryFront,
  type CategoryScope,
  type Change,
  DIRECTORY_PAGE_SIZE,
  type DirectoryPage,
  type DirectoryQuery,
  type HealthReport,
  type HubNewsItem,
  type HubStory,
  type SearchQuery,
  type SearchResult,
  type Shelf,
  type Stats,
  type StoryChange,
  type TodayFront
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
import { instantOf } from './instant.ts'
import { lastReachedOf } from './last-reached.ts'
import { scopeOf } from './store-scope.ts'

/** How many apps a home shelf holds: five columns of three (§19.3's lockup columns). */
const SHELF_SIZE = 15

/** How many feature cards the featured shelf holds. */
const FEATURED_SIZE = 6

/** How many results one page of a search returns when the caller does not say. */
// Twenty-four rather than fifty: a page of the Apps tab is a page of raw feed icons from hosts the optimiser
// cannot reach, and fifty of them weighed five megabytes on the preview (§7.10).
const SEARCH_PAGE_SIZE = 24

/** How many sources a search answers with. More than this is one or two letters, which name nothing yet. */
const SEARCH_SOURCES = 100

const isForWordsAlone = (query: SearchQuery): boolean =>
  query.q.trim() !== '' &&
  query.category === undefined &&
  query.except === undefined &&
  query.source === undefined &&
  query.trust === undefined &&
  (query.flags === undefined || query.flags.length === 0)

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
const toCatalogListing = (row: CatalogRow): Listing => {
  const labels = catalogLabels(row)
  return {
    app: {
      bundleId: row.bundleId,
      name: row.name,
      ...(row.subtitle === null ? {} : { subtitle: row.subtitle }),
      ...(row.developer === null ? {} : { developer: row.developer }),
      ...(row.iconUrl === null ? {} : { iconUrl: row.iconUrl }),
      ...(row.category === null ? {} : { category: row.category }),
      ...(row.tint === null ? {} : { tint: row.tint }),
      beta: labels.includes('beta'),
      labels,
      ...(labels.includes('mature') ? { sensitive: true } : {}),
      screenshots: asScreenshots(row.screenshots)
    },
    kinds: asKinds(row.kinds)
  }
}

/**
 * A listing with the blur its catalogue row has. The row can be mature where the copy is not known to be, while the
 * copy's feed has not been read since an upgrade, and an app's page must not show what its shelf blurs.
 */
const withRowBlur = (listing: Listing, row: CatalogRow): Listing =>
  listing.app.sensitive === true || !catalogLabels(row).includes('mature')
    ? listing
    : { ...listing, app: { ...listing.app, labels: ['mature', ...listing.app.labels], sensitive: true } }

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

/** What a reader's store takes on Today (redesign spec §7.6). Without a store chosen neither says anything. */
interface StoreTakes {
  /** The sources it refuses, by id. A card or a shelf with an Add leaves them out. */
  refused: readonly string[]
  /** Whether it can get a source's copy of an app, for the picks, which have a Get for each and no Add. */
  isGettable?: (copy: ListedCopy) => boolean
}

async function takesOf(store: StoreFilter): Promise<StoreTakes> {
  if (store === 'all') {
    return { refused: [] }
  }
  const factsById = new Map(
    (await sources.withContents(handle())).map((row) => [
      row.id,
      { ...toSourceView(row), feedUrl: row.url, hasPalApp: row.hasPalApp, hasOtherApp: row.hasOtherApp }
    ])
  )

  return {
    refused: [...factsById].filter((entry) => !isForStore(resolvedSource(entry[1]), store)).map((entry) => entry[0]),
    isGettable: (copy) => {
      const facts = factsById.get(copy.sourceId)
      return (
        facts !== undefined &&
        canTakeCopy(store, {
          feedUrl: facts.feedUrl,
          hasPalApp: facts.hasPalApp,
          hasOtherApp: facts.hasOtherApp,
          kinds: asKinds(copy.kinds),
          ...(copy.downloadUrl === null ? {} : { downloadUrl: copy.downloadUrl })
        })
      )
    }
  }
}

/** The sources Apps shows, which offers no Add: one the store refuses is among them. */
export async function topSourcesOf(limit: number, store: StoreFilter): Promise<readonly SourceView[]> {
  return (await sources.top(handle(), limit, undefined, scopeOf(store))).map(toSourceView)
}

/**
 * The numbers strip, cached under `catalog` like every other read across sources.
 *
 * `lastIndexedAtOf` below stays uncached because the health route must not report the past; a home page may, for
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

export async function directoryOf(query: DirectoryQuery, store: StoreFilter): Promise<DirectoryPage> {
  const db = handle()
  const scope = scopeOf(store)
  const filter = {
    ...(query.trust === undefined ? {} : { trust: query.trust }),
    ...(query.query === undefined ? {} : { query: query.query }),
    ...(scope === undefined ? {} : { kinds: scope.kinds })
  }
  const [rows, total] = await Promise.all([
    sources.directory(db, {
      ...filter,
      isTiered: query.isTiered === true,
      limit: DIRECTORY_PAGE_SIZE,
      offset: Math.max(0, query.page - 1) * DIRECTORY_PAGE_SIZE
    }),
    sources.directoryTotal(db, filter)
  ])

  return { sources: rows.map(toSourceView), total }
}

export async function directoryTotalOf(store: StoreFilter): Promise<number> {
  const scope = scopeOf(store)

  return sources.directoryTotal(handle(), scope === undefined ? {} : { kinds: scope.kinds })
}

/** As Games lists them: an emulator is a game first. */
export const isEmulator = (entry: CatalogRow): boolean => entry.emulator && entry.category === 'games'

export async function canonicalAppOf(bundleId: string): Promise<CanonicalApp | null> {
  const db = handle()
  const entry = await catalog.byBundleId(db, bundleId)
  if (entry === undefined) {
    return null
  }

  const carriers = await catalog.carriers(db, bundleId)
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
      ...(entry.category === null ? {} : { category: entry.category }),
      localized: {},
      screenshots: [],
      versionCount: 0,
      privacy: {},
      isEmulator: isEmulator(entry),
      carriers: carriers.map((carrier) => toCarrierView(carrier, bundleId))
    }
  }

  const detail = toAppDetail(row, canonical.source, await versions.forApp(db, canonical.source.id, bundleId))

  const lastReachedAt = await lastReachedOf(db, canonical.source)

  return {
    listing: withRowBlur(detail.listing, entry),
    ...(entry.category === null ? {} : { category: entry.category }),
    ...(detail.description === undefined ? {} : { description: detail.description }),
    ...(detail.tint === undefined ? {} : { tint: detail.tint }),
    ...(detail.latest === undefined ? {} : { latest: detail.latest }),
    localized: detail.localized,
    screenshots: detail.screenshots,
    versionCount: detail.versionCount,
    privacy: detail.privacy,
    isEmulator: isEmulator(entry),
    ...(lastReachedAt === undefined ? {} : { lastReachedAt }),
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
  labels: carrier.labels,
  kinds: asKinds(carrier.kinds),
  installHref: `/sources/${carrier.source.slug}/apps/${encodeURIComponent(bundleId)}`,
  feedUrl: carrier.source.url,
  hasPalApp: carrier.hasPalApp,
  hasOtherApp: carrier.hasOtherApp,
  ...(carrier.downloadUrl === null ? {} : { downloadUrl: carrier.downloadUrl }),
  ...(carrier.size === null || carrier.size === 0 ? {} : { size: carrier.size })
})

export async function versionsOf(bundleId: string): Promise<readonly VersionView[]> {
  const db = handle()
  const entry = await catalog.byBundleId(db, bundleId)
  if (entry === undefined) {
    return []
  }

  const source = await sources.byId(db, entry.canonicalSourceId)
  if (source === undefined) {
    return []
  }

  return (await versions.forApp(db, source.id, bundleId)).map(toVersionView)
}

/** An item with the source that published it and the app it names, or `null` when the row cannot be shown. */
function toHubNewsItem(row: NewsWithSource): HubNewsItem | null {
  const item = toNewsItem(row)
  // A source no run has reached has no name of its own yet. Its slug is permanent and readable, which is more
  // than a blank byline offers.
  return item === null
    ? null
    : {
        ...item,
        sourceSlug: row.sourceSlug,
        sourceName: row.sourceName ?? row.sourceSlug,
        source: toSourceView(row.source),
        ...(row.app === null ? {} : { listing: toListing(row.app, row.source) })
      }
}

export async function newsOf(
  limit: number,
  store: StoreFilter,
  options?: RecentOptions
): Promise<readonly HubNewsItem[]> {
  const rows = await news.recent(handle(), limit, scopeOf(store), (await instantOf()) ?? undefined, options)

  return rows.map(toHubNewsItem).filter((item) => item !== null)
}

/** How many apps, sources and news items Today's shelves hold. */
// Twelve new apps fill four columns of three, so none has one app alone.
const NEW_AND_UPDATED_SIZE = 12
const TOP_SOURCES_SIZE = 6
const NEWS_SIZE = 6

/** Text by its code units, which is the order SQLite gives a slug. */
const inOrder = (left: string, right: string): number => (left === right ? 0 : left < right ? -1 : 1)

// The cards take turns over an order that no update moves. The repository answers sources by slug, and news by date.
const featureOrder = (left: FeatureCandidate, right: FeatureCandidate): number =>
  inOrder(left.source.slug, right.source.slug) || inOrder(left.item.identifier, right.item.identifier)

type TodayCards = Pick<TodayFront, 'app' | 'feature' | 'picks' | 'spotlight'>

/** What any store installs. A card invites a reader to get its app, so one that no store installs is not on one. */
const INSTALLABLE = { kinds: [...new Set(STORE_IDS.flatMap((store) => kindsFor(store)))] }

/** Anything a card could show, by whose it is. */
interface OfSource {
  source: SourceRow
}

/** What the first group with an answer gives. */
function firstOf<T, R>(
  groups: readonly (readonly T[])[],
  choose: (group: readonly T[]) => R | undefined
): R | undefined {
  for (const group of groups) {
    const chosen = choose(group)
    if (chosen !== undefined) {
      return chosen
    }
  }

  return undefined
}

/** The candidates of the sources that are vouched for, then the rest. */
const byTurn = <T extends OfSource>(candidates: readonly T[]): T[][] =>
  inTurns(candidates, (candidate) => candidate.source)

/**
 * The newest story, from candidates in that order. Between two of one date a store's own source comes first, then one
 * that is vouched for, and the day decides the rest.
 */
function newestOf(candidates: readonly FeatureCandidate[], day: string): FeatureCandidate | undefined {
  const date = candidates[0]?.item.date?.getTime()
  const newest = candidates.filter((candidate) => candidate.item.date?.getTime() === date).toSorted(featureOrder)

  return firstOf(
    inTiers(newest, (candidate) => candidate.source),
    (tier) => pickDaily(tier, day)
  )
}

/**
 * The app a story is about as the catalogue has it, where a Get that insists on the copy of the story's own source would
 * lose a reader something; `null` where that copy will do (redesign spec §7.6). It has the kinds of every copy, because
 * Get takes another where the recommended one is not for the store.
 */
async function insteadOfOwn(slug: string, bundleId: string, store: StoreFilter): Promise<Listing | null> {
  const db = handle()
  const row = await catalog.byBundleId(db, bundleId)
  if (row === undefined) {
    return null
  }
  const listing = toCatalogListing(row)
  const carriers = (await catalog.carriers(db, bundleId)).map((carrier) => toCarrierView(carrier, bundleId))

  return isCopyEnough(resolvedApp(listing.app, `/apps/${encodeURIComponent(bundleId)}`, carriers), slug, store)
    ? null
    : { ...listing, kinds: [...new Set(carriers.flatMap((carrier) => carrier.kinds))] }
}

/** The app of a story as Get takes it where the story's own copy is not the one; `null` where it is. */
async function otherCopyFor(
  story: Pick<FeatureCandidate, 'recommended'>,
  slug: string,
  app: AppRow | null,
  store: StoreFilter
): Promise<Listing | null> {
  if (story.recommended !== null) {
    return toCatalogListing(story.recommended)
  }

  return app === null ? null : insteadOfOwn(slug, app.bundleId, store)
}

/** One item with the app it is about, which has a Get for the reader's store or is not named. */
export async function storyOf(slug: string, id: string, store: StoreFilter): Promise<HubStory | null> {
  const row = await news.bySlug(handle(), slug, id, scopeOf(store) ?? INSTALLABLE)
  const item = row === undefined ? null : toHubNewsItem(row)
  if (row === undefined || item === null) {
    return null
  }

  const other = await otherCopyFor(row, slug, row.app, store)
  const listing = other ?? item.listing
  const original = await news.original(handle(), row)

  return {
    ...item,
    ...(item.listing === undefined || other !== null ? {} : { getFrom: item.sourceSlug }),
    // The catalogue's copy may be mature where this source's says nothing of it, as on the app's own page.
    ...(listing === undefined ? {} : { listing: row.known === null ? listing : withRowBlur(listing, row.known) }),
    original: { slug: original.sourceSlug, id: original.identifier }
  }
}

const idsOf = (apps: readonly AppRow[] = []): string[] => apps.map((app) => app.bundleId)

/** The cards chosen for one day. One that nothing qualifies for is left out, never filled with something else. */
async function cardsOf(now: Date, day: string, store: StoreFilter, takes: StoreTakes): Promise<TodayCards> {
  const db = handle()
  const scope = scopeOf(store) ?? INSTALLABLE
  const exceptSources = takes.refused
  const gettable = takes.isGettable === undefined ? {} : { isGettable: takes.isGettable }
  const [recent, leading] = await Promise.all([
    today.featureCandidates(db, { scope, now }),
    today.appCandidates(db, { scope, now })
  ])

  // One card after the other, because none repeats what stands on the ones before it.
  const feature = firstOf(byTurn(recent), (tier) => newestOf(tier, day))
  const onFeature = feature === undefined ? [] : [feature.app.bundleId]
  const isFeatured = (candidate: OfSource): boolean =>
    feature !== undefined && isSameToReader(candidate.source, feature.source)

  const turnsWithout = async (except: readonly string[]) =>
    byTurn(
      (await today.picksCandidates(db, { scope, now, except, ...gettable })).filter(
        (candidate) => !isFeatured(candidate)
      )
    )
  // A store's own source takes turns with the others that are vouched for: alone it would have the card for good.
  const turn = firstOf(await turnsWithout(onFeature), (group) => pickDaily(group, day))

  const isPicked = (candidate: OfSource): boolean => turn !== undefined && isSameToReader(candidate.source, turn.source)
  const every = await today.spotlightCandidates(db, { scope, except: onFeature, exceptSources })
  // Without what the picks show, so the five that are left are chosen after.
  const free = await today.spotlightCandidates(db, {
    scope,
    except: [...onFeature, ...idsOf(turn?.apps)],
    exceptSources
  })
  const freeOf = (candidate: OfSource) =>
    isPicked(candidate) ? undefined : free.find((other) => other.source.id === candidate.source.id)
  // The turn goes round every candidate, and not only the free ones, which change with the picks.
  const lit = firstOf(byTurn(every), (group) =>
    pickDailyApart(group, day, (candidate) => freeOf(candidate) === undefined || isFeatured(candidate))
  )
  // Better the feature's source again than no picks, and better other picks than no spotlight.
  const spotlight = lit === undefined ? (free.find((candidate) => !isPicked(candidate)) ?? every[0]) : freeOf(lit)
  const picks =
    spotlight !== undefined && isPicked(spotlight)
      ? firstOf(await turnsWithout([...onFeature, ...idsOf(spotlight.featured)]), (group) =>
          pickDaily(
            group.filter((candidate) => !isPicked(candidate)),
            day
          )
        )
      : turn

  const onCards = new Set([...onFeature, ...idsOf(picks?.apps), ...idsOf(spotlight?.featured)])
  const isTaken = (candidate: AppCandidate): boolean => onCards.has(candidate.row.bundleId)
  // The six stay the same while the other cards change by the day, so the turn goes round all of them.
  const app = firstOf(
    byTurn(leading.filter((candidate) => !onFeature.includes(candidate.row.bundleId))),
    (group) =>
      pickDailyApart(
        group.slice(0, FEATURED_SIZE).toSorted((left, right) => inOrder(left.row.bundleId, right.row.bundleId)),
        day,
        isTaken
      ) ?? group.find((candidate) => !isTaken(candidate))
  )

  const other = feature === undefined ? null : await otherCopyFor(feature, feature.source.slug, feature.app, store)
  const headerUrl = spotlight?.source.headerUrl ?? null
  const line = spotlight?.source.subtitle ?? spotlight?.source.description ?? null
  const tint = feature?.item.tint ?? feature?.app.tint ?? feature?.source.tint ?? null
  const item =
    feature === undefined
      ? null
      : toHubNewsItem({
          ...feature.item,
          sourceSlug: feature.source.slug,
          sourceName: feature.source.name,
          source: feature.source,
          app: feature.app,
          // No mature item is a candidate.
          isMature: false
        })

  return {
    ...(feature === undefined || item === null
      ? {}
      : {
          feature: {
            item,
            ...(other === null
              ? { listing: toListing(feature.app, feature.source), getFrom: feature.source.slug }
              : { listing: other }),
            ...(tint === null ? {} : { tint })
          }
        }),
    ...(spotlight === undefined || headerUrl === null
      ? {}
      : {
          spotlight: {
            source: toSourceView(spotlight.source),
            headerUrl,
            ...(spotlight.source.tint === null ? {} : { tint: spotlight.source.tint }),
            ...(line === null ? {} : { line }),
            featured: spotlight.featured.map((app) => toListing(app, spotlight.source))
          }
        }),
    ...(app === undefined ? {} : { app: toCatalogListing(app.row) }),
    ...(picks === undefined
      ? {}
      : {
          picks: {
            source: toSourceView(picks.source),
            listings: picks.apps.map((entry) => toListing(entry, picks.source)),
            isOwnChoice: picks.isOwnChoice
          }
        })
  }
}

/** Today's page, by the rules of redesign spec §7.6. Its day is the catalogue's, so it holds until the next deployment. */
export async function todayOf(store: StoreFilter): Promise<TodayFront> {
  const db = handle()
  const scope = scopeOf(store)
  const now = await instantOf()
  const day = now === null ? null : now.toISOString().slice(0, 10)
  const takes = await takesOf(store)
  const [cards, newest, popular, topSources, items] = await Promise.all([
    now === null || day === null ? {} : cardsOf(now, day, store, takes),
    today.newAndUpdated(db, { now, limit: NEW_AND_UPDATED_SIZE, ...(scope === undefined ? {} : { scope }) }),
    catalog.shelf(db, 'popular', SHELF_SIZE, scope),
    sources.top(db, TOP_SOURCES_SIZE, undefined, scope, takes.refused),
    newsOf(NEWS_SIZE, store, { isOnePerSource: true })
  ])

  return {
    day,
    ...cards,
    newAndUpdated: newest.map(toCatalogListing),
    popular: popular.map(toCatalogListing),
    topSources: topSources.map(toSourceView),
    news: items
  }
}

/** A day, or nothing for one that is unknown or after the last run: a search engine stops believing a wrong date. */
const changedOn = (at: Date | null, now: Date | null): Pick<Change, 'changed'> =>
  at === null || (now !== null && at > now) ? {} : { changed: at.toISOString().slice(0, 10) }

export async function appChangesOf(part: CatalogPart): Promise<readonly Change[]> {
  const [rows, now] = await Promise.all([catalog.changes(handle(), part), instantOf()])

  return rows.map((row) => ({ id: row.bundleId, ...changedOn(row.changedAt, now) }))
}

export async function sourceIdsOf(): Promise<Readonly<Record<string, string>>> {
  return Object.fromEntries((await sources.all(handle())).map((row) => [row.id, row.slug]))
}

export async function sourceChangesOf(): Promise<readonly Change[]> {
  const [rows, now] = await Promise.all([sources.changes(handle()), instantOf()])

  // The page of a source with no apps says only that, and a search engine takes it for one that is missing.
  return rows.filter((row) => row.appCount > 0).map((row) => ({ id: row.slug, ...changedOn(row.changedAt, now) }))
}

export async function sourceNewsChangesOf(): Promise<readonly Change[]> {
  const now = await instantOf()

  return (await news.newestOfEach(handle(), now)).map((row) => ({ id: row.sourceSlug, ...changedOn(row.date, now) }))
}

export async function storyChangesOf(): Promise<readonly StoryChange[]> {
  const [rows, now] = await Promise.all([news.originals(handle()), instantOf()])

  return rows.map((row) => ({ slug: row.sourceSlug, id: row.identifier, ...changedOn(row.date, now) }))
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

const DAY_MS = 86_400_000

/** The UTC day of an instant as a number. One that never was comes before them all. */
const dayOf = (at: Date | null): number => (at === null ? 0 : Math.floor(at.getTime() / DAY_MS))

/** The sources and how the last run found them. Those last read on one day stay in the slug's order. */
export async function healthOf(): Promise<HealthReport> {
  const rows = await sources.withLastReached(handle())
  const asked = rows.flatMap((row) => (row.source.lastFetchedAt === null ? [] : [row.source.lastFetchedAt.getTime()]))
  const failing = rows
    // One that no run has asked yet has not failed to answer.
    .filter((row) => row.source.status === 'error')
    .toSorted((left, right) => dayOf(right.lastReachedAt) - dayOf(left.lastReachedAt))

  return {
    checkedAt: asked.length === 0 ? null : new Date(Math.max(...asked)).toISOString(),
    total: rows.length,
    working: rows.filter((row) => row.source.status === 'ok').length,
    failing: failing.map((row) => ({
      source: toSourceView(row.source),
      since: row.lastReachedAt?.toISOString() ?? null,
      reason: reasonOf(row.source.error)
    }))
  }
}

/**
 * A search.
 *
 * The route handler in front of it sets the edge cache header; the read itself is the snapshot's FTS5 index, which
 * answers in a tenth of a millisecond (ADR 0044).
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
    ...(query.except === undefined ? {} : { except: query.except }),
    ...(query.trust === undefined ? {} : { maxTrustRank: TRUST_RANK[query.trust] ?? 3 }),
    ...(query.store === undefined ? {} : { kinds: kindsFor(query.store) }),
    ...(source === undefined ? {} : { sourceId: source.id }),
    ...(query.flags === undefined || query.flags.length === 0 ? {} : { flags: query.flags }),
    ...(query.sort === undefined ? {} : { sort: query.sort }),
    now: await instantOf(),
    limit,
    offset
  }

  const [page, found] = await Promise.all([
    catalog.searchPage(db, query.q, filters),
    // The filters are about apps, and a later page has the sources of the first.
    isForWordsAlone(query) && offset === 0
      ? sources.search(db, query.q, {
          limit: query.limit ?? SEARCH_SOURCES,
          ...(query.store === undefined ? {} : { kinds: kindsFor(query.store) })
        })
      : undefined
  ])

  return {
    listings: page.rows.map(toCatalogListing),
    total: page.total,
    nextOffset: offset + page.rows.length < page.total ? offset + page.rows.length : null,
    ...(page.isLoose === true ? { isLoose: true } : {}),
    ...(found === undefined ? {} : { sources: found.rows.map(toSourceView), sourcesTotal: found.total })
  }
}
