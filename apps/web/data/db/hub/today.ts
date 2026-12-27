/** Today's page: its cards by the day, and its shelves (redesign spec §7.6). */
import { catalog } from '@altshelf/db/repository/catalog'
import { isSameToReader } from '@altshelf/db/repository/source-name'
import { sources } from '@altshelf/db/repository/sources'
import { type AppCandidate, type FeatureCandidate, type ListedCopy, today } from '@altshelf/db/repository/today'
import { inTiers, inTurns } from '@altshelf/db/repository/vouched'
import type { AppRow } from '@altshelf/db/schema/apps'
import type { SourceRow } from '@altshelf/db/schema/sources'
import { pickDaily, pickDailyApart } from '@/lib/daily'
import type { StoreFilter } from '@/modules/shell/preferences'
import { canTakeCopy, isForStore, resolvedSource } from '@/modules/storefront/get-links'
import { handle } from '../../database.ts'
import type { TodayFront } from '../../hub-types.ts'
import { toListing, toSourceView } from '../../types.ts'
import { instantOf } from '../instant.ts'
import { INSTALLABLE, scopeOf } from '../store-scope.ts'
import { asKinds, toCatalogListing } from './listings.ts'
import { FEATURED_SIZE, SHELF_SIZE } from './shelves.ts'
import { newsOf, otherCopyFor, toHubNewsItem } from './stories.ts'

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
