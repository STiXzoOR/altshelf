/**
 * What may stand on each of Today's cards, by rule from what the feeds publish (redesign spec §7.6).
 *
 * AltShelf has no editors, so a card is chosen and never written. These are the candidates; the page's data layer picks
 * one of each by the day. Tweaked sources and apps are candidates like any other. Mature ones never are, because a
 * blurred card shows nothing, and an app counts as mature when its catalogue row says so too: a source can carry one
 * without saying it does.
 */
import { and, asc, desc, eq, getTableColumns, gte, inArray, isNotNull, lte, ne, or, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { type AppRow, appsTable } from '../schema/apps.ts'
import { type CatalogRow, catalogTable } from '../schema/catalog.ts'
import { type NewsRow, newsTable } from '../schema/news.ts'
import { type SourceRow, sourcesTable } from '../schema/sources.ts'
import { versionsTable } from '../schema/versions.ts'
import { isSecondOfTwo, mayLead } from './catalog.ts'
import { decidedCategory } from './decided-category.ts'
import { datedByNow, isDatedByNow, newestFirst } from './latest-date.ts'
import { catalogLabels, isMatureSource, isUnread, type LabelledRow } from './listing-labels.ts'
import { inScope, type StoreScope } from './scope.ts'
import { sourceColumns } from './source-columns.ts'
import { firstOfEach, onePerName } from './source-name.ts'
import { trustOrder } from './sources.ts'
import { archiveUrl } from './versions.ts'
import { tierOrder } from './vouched.ts'

/** A news item with a picture, and the app it is about as its own source lists it. */
export interface FeatureCandidate {
  item: NewsRow
  source: SourceRow
  app: AppRow
  /**
   * The catalogue's own row, where a reader gets the app from another source: AltStore lists Delta for its readers without
   * saying how its copy installs. `null` when the source's own copy will do.
   */
  recommended: CatalogRow | null
}

/** An app that may lead a page and has a line of its own to be its headline. */
export interface AppCandidate {
  row: CatalogRow
  /** The source of the recommended copy. */
  source: SourceRow
}

/** A source with a header image, and the apps it puts first. */
export interface SpotlightCandidate {
  source: SourceRow
  featured: AppRow[]
}

/** A source with enough apps to fill a list. */
export interface PicksCandidate {
  source: SourceRow
  apps: AppRow[]
  /** Whether the source chose them. Otherwise they are its newest, and the card says no more than whose they are. */
  isOwnChoice: boolean
}

export interface TodayOptions {
  scope?: StoreScope
}

export interface CardOptions extends TodayOptions {
  /** The apps that already stand on another card, by bundle id. */
  except?: readonly string[]
}

export interface SpotlightOptions extends CardOptions {
  /** The sources that may not stand on the card, by id: those the reader's store refuses. */
  exceptSources?: readonly string[]
}

/** One source's copy of an app, by what decides whether a store can get it from there. */
export interface ListedCopy {
  sourceId: string
  kinds: readonly string[]
  /** The archive of its newest version. */
  downloadUrl: string | null
}

export interface PicksOptions extends CardOptions {
  /** When the catalogue was last indexed: an app dated later is no newer than an undated one. */
  now: Date
  /** Whether the reader's store can get this copy. Without it every copy of the store's kinds is one. */
  isGettable?: (copy: ListedCopy) => boolean
}

export interface FeatureOptions extends TodayOptions {
  /** When the catalogue was last indexed: the windows and the weeks are counted back from it. */
  now: Date
}

export interface NewAndUpdatedOptions extends TodayOptions {
  /** When the catalogue was last indexed; `null` before the first run, and then no date is too far ahead. */
  now: Date | null
  limit: number
}

const DAY = 86_400_000
const WEEK = 7 * DAY

/** How far back the feature card looks, in days, and how far when nothing that recent qualifies. */
const WINDOW = 30
const WIDER_WINDOW = 90

/** How many of a source's apps a card carries: the five AltStore shows. */
const FEATURED_SHOWN = 5

/** How many apps make a list worth a card. */
const PICKS_MINIMUM = 3

/**
 * Whether a source is mature, or may be with nobody having said: its feed's own word is not known yet, and no reviewer
 * has given a trust or a flag that would stand in for it. A hidden card is allowed and a mature one is not.
 */
const mayBeMature = (source: SourceRow): boolean =>
  isMatureSource(source) || (isUnread(source) && source.trust === 'unverified' && source.flags.length === 0)

const isMatureRow = (row: LabelledRow | null): boolean => row !== null && catalogLabels(row).includes('mature')

const timeOf = (candidate: FeatureCandidate): number => candidate.item.date?.getTime() ?? 0

/** An app a card may show, before its whole row is worth reading. */
interface ListedApp {
  rowid: number
  bundleId: string
  name: string
  beta: boolean
  latestDate: Date | null
}

/** Which of a source's listed apps a card shows, in order. */
type Choose = (source: SourceRow, listed: readonly ListedApp[]) => readonly ListedApp[]

/** The apps a source features that are listed, in the feed's order. */
const featuredOf: Choose = (source, listed) => {
  const byId = new Map(listed.map((app) => [app.bundleId, app]))
  return [...new Set(source.featuredApps)].flatMap((bundleId) => byId.get(bundleId) ?? [])
}

/** The same, or every listed app when the source features none of them. */
const featuredOrFirst: Choose = (source, listed) => {
  const featured = featuredOf(source, listed)
  return featured.length > 0 ? featured : listed
}

/**
 * Three or more the source features, or else its newest: an undated one comes last, and a tie keeps the feed's order. An
 * app and its beta share a name, and nobody chose both, so they are one place on the list, the finished one's.
 */
const featuredOrNewest =
  (now: Date): Choose =>
  (source, listed) => {
    const featured = featuredOf(source, listed)
    const dateOf = (app: ListedApp): number => datedByNow(app.latestDate, now) ?? Number.NEGATIVE_INFINITY

    if (featured.length >= PICKS_MINIMUM) {
      return featured
    }

    const finishedFirst = [...listed.filter((app) => !app.beta), ...listed.filter((app) => app.beta)]
    return firstOfEach(finishedFirst, (app) => app.name).toSorted((left, right) =>
      dateOf(left) === dateOf(right) ? 0 : dateOf(right) - dateOf(left)
    )
  }

/**
 * The first five apps `choose` puts on each source's card, by source id.
 *
 * Two reads, because these sources list thousands of apps between them and a card shows five: what decides first, then
 * the rows that were chosen. A feed is written in its own order, so `rowid` is that order.
 */
async function appsForCards(
  db: Db,
  from: readonly SourceRow[],
  choose: Choose,
  options: CardOptions & Pick<PicksOptions, 'isGettable'>
): Promise<Map<string, AppRow[]>> {
  const rowid = sql<number>`${appsTable}.rowid`
  const rows = await db
    .select({
      rowid,
      sourceId: appsTable.sourceId,
      bundleId: appsTable.bundleId,
      name: appsTable.name,
      beta: appsTable.beta,
      latestDate: appsTable.latestDate,
      kinds: appsTable.kinds,
      newest: {
        sourceId: versionsTable.sourceId,
        assetUrls: versionsTable.assetUrls,
        downloadUrl: versionsTable.downloadUrl,
        kind: versionsTable.kind
      },
      // The key leads: Drizzle calls a joined row absent when its first column is null, and `labels` may be.
      row: {
        bundleId: catalogTable.bundleId,
        labels: catalogTable.labels,
        flags: catalogTable.flags,
        kinds: catalogTable.kinds
      }
    })
    .from(appsTable)
    .leftJoin(catalogTable, eq(catalogTable.bundleId, appsTable.bundleId))
    .leftJoin(
      versionsTable,
      and(
        eq(versionsTable.sourceId, appsTable.sourceId),
        eq(versionsTable.bundleId, appsTable.bundleId),
        eq(versionsTable.position, 0)
      )
    )
    .where(
      and(
        inArray(
          appsTable.sourceId,
          from.map((source) => source.id)
        ),
        inScope(appsTable.kinds, options.scope)
      )
    )
    .orderBy(rowid)

  const isTaken = (bundleId: string): boolean => options.except?.includes(bundleId) === true
  const isGettable = (row: (typeof rows)[number]): boolean =>
    options.isGettable?.({
      sourceId: row.sourceId,
      kinds: row.kinds,
      downloadUrl: row.newest === null ? null : archiveUrl(row.newest)
    }) ?? true
  const listed = Map.groupBy(
    rows.filter((row) => !isMatureRow(row.row) && !isTaken(row.bundleId) && isGettable(row)),
    (row) => row.sourceId
  )
  const chosen = from.map((source) => ({
    id: source.id,
    apps: choose(source, listed.get(source.id) ?? []).slice(0, FEATURED_SHOWN)
  }))

  const whole = await db
    .select({ rowid, app: appsTable, category: decidedCategory })
    .from(appsTable)
    .leftJoin(catalogTable, eq(catalogTable.bundleId, appsTable.bundleId))
    .where(
      inArray(
        rowid,
        chosen.flatMap((card) => card.apps.map((app) => app.rowid))
      )
    )
  const byRowid = new Map(whole.map((row) => [row.rowid, { ...row.app, category: row.category }]))

  return new Map(chosen.map((card) => [card.id, card.apps.flatMap((app) => byRowid.get(app.rowid) ?? [])]))
}

/**
 * Whether a source may stand on a card that invites a reader to add it. Of the three statuses, `ok` is what the Source
 * health page calls working. `error` is a feed that failed when it was last read, once or for weeks, and is out. `never`
 * is one no run has asked, which nothing is known to be wrong with; `mayBeMature` has its own say about that one.
 */
const isAnswering = ne(sourcesTable.status, 'error')

/** Asked before one source of each name is taken, so that a refused one does not keep its namesake out. */
const mayStand = (source: SourceRow, options: SpotlightOptions): boolean =>
  !mayBeMature(source) && options.exceptSources?.includes(source.id) !== true

export const today = {
  /**
   * The news items the feature card may show, newest first: each with a picture and an app the same source lists, which
   * the store can install from there or from the recommended source, at most one per source per week. An item dated after
   * `now` is pinned (CONTEXT.md) and is not news. One that mirrors repeat is taken once, from the source `news.recent`
   * credits.
   */
  async featureCandidates(db: Db, options: FeatureOptions): Promise<FeatureCandidate[]> {
    const since = (days: number) => new Date(options.now.getTime() - days * DAY)
    const rows = await db
      .select({
        item: newsTable,
        source: sourceColumns,
        app: appsTable,
        category: decidedCategory,
        row: catalogTable,
        isOwnCopy: (inScope(appsTable.kinds, options.scope) ?? sql`1`).mapWith(Boolean).as('is_own_copy')
      })
      .from(newsTable)
      .innerJoin(sourcesTable, and(eq(sourcesTable.id, newsTable.sourceId), eq(sourcesTable.blocked, false)))
      .innerJoin(
        appsTable,
        and(eq(appsTable.sourceId, newsTable.sourceId), eq(appsTable.bundleId, newsTable.appBundleId))
      )
      .leftJoin(catalogTable, eq(catalogTable.bundleId, appsTable.bundleId))
      .where(
        and(
          or(inScope(appsTable.kinds, options.scope), inScope(catalogTable.kinds, options.scope)),
          isNotNull(newsTable.title),
          isNotNull(newsTable.imageUrl),
          gte(newsTable.date, since(WIDER_WINDOW)),
          lte(newsTable.date, options.now)
        )
      )
      .orderBy(desc(newsTable.date), tierOrder, trustOrder, asc(sourcesTable.slug), asc(newsTable.identifier))

    const eligible = rows
      .filter((row) => !mayBeMature(row.source) && !isMatureRow(row.row))
      .map((row) => ({
        item: row.item,
        source: row.source,
        app: { ...row.app, category: row.category },
        recommended: row.isOwnCopy ? null : row.row
      }))
    const items = firstOfEach(eligible, (candidate) => `${timeOf(candidate)} ${candidate.item.title}`)
    const recent = items.filter((candidate) => timeOf(candidate) >= since(WINDOW).getTime())

    return firstOfEach(recent.length > 0 ? recent : items, (candidate) => {
      const week = Math.floor((options.now.getTime() - timeOf(candidate)) / WEEK)
      return `${week} ${candidate.source.id}`
    })
  },

  /**
   * The apps the app card may show: what the featured shelf lets lead, with a line of its own, from a source that may
   * stand on a card. The newest first, as on that shelf.
   */
  async appCandidates(db: Db, options: FeatureOptions): Promise<AppCandidate[]> {
    const rows = await db
      .select({ row: catalogTable, source: sourceColumns })
      .from(catalogTable)
      .innerJoin(
        sourcesTable,
        and(eq(sourcesTable.id, catalogTable.canonicalSourceId), eq(sourcesTable.blocked, false))
      )
      .where(
        and(
          isNotNull(catalogTable.subtitle),
          mayLead(catalogTable, undefined, options.scope),
          sql`not ${isSecondOfTwo(undefined, options.scope)}`
        )
      )
      .orderBy(newestFirst(options.now), asc(catalogTable.bundleId))

    return rows.filter((candidate) => !mayBeMature(candidate.source))
  },

  /**
   * The sources the spotlight may show: each with a header image that is not its icon again, and at least one app the
   * store can install. By slug, because the day's turn needs an order that no update moves.
   */
  async spotlightCandidates(db: Db, options: SpotlightOptions): Promise<SpotlightCandidate[]> {
    const rows = await db
      .select(sourceColumns)
      .from(sourcesTable)
      .where(
        and(
          eq(sourcesTable.blocked, false),
          isAnswering,
          isNotNull(sourcesTable.headerUrl),
          sql`${sourcesTable.headerUrl} is not ${sourcesTable.iconUrl}`
        )
      )
      .orderBy(asc(sourcesTable.slug))
    const eligible = rows.filter((source) => mayStand(source, options))
    const apps = await appsForCards(db, eligible, featuredOrFirst, options)

    return onePerName(
      eligible
        .map((source) => ({ source, featured: apps.get(source.id) ?? [] }))
        .filter((candidate) => candidate.featured.length > 0),
      (candidate) => candidate.source
    )
  },

  /**
   * The sources with three or more apps the store can install, each with the first five it features, or with its five
   * newest where it features fewer than three. By slug. Each app has a Get for that source's copy, so what counts is
   * whether the store can get the copy (`isGettable`), and not whether it takes the source.
   */
  async picksCandidates(db: Db, options: PicksOptions): Promise<PicksCandidate[]> {
    const rows = await db
      .select(sourceColumns)
      .from(sourcesTable)
      .where(and(eq(sourcesTable.blocked, false), isAnswering))
      .orderBy(asc(sourcesTable.slug))
    const eligible = rows.filter((source) => !mayBeMature(source))
    const apps = await appsForCards(db, eligible, featuredOrNewest(options.now), options)

    return onePerName(
      eligible
        .map((source) => {
          const chosen = apps.get(source.id) ?? []
          return {
            source,
            apps: chosen,
            isOwnChoice: chosen.every((app) => source.featuredApps.includes(app.bundleId))
          }
        })
        .filter((candidate) => candidate.apps.length >= PICKS_MINIMUM),
      (candidate) => candidate.source
    )
  },

  /**
   * AltStore's "New & Updated": the newest versions in the catalogue, at most one per recommended source, so one feed
   * that updates everything in a night does not fill the shelf. Mature rows stay, because a shelf blurs them.
   */
  async newAndUpdated(db: Db, options: NewAndUpdatedOptions): Promise<CatalogRow[]> {
    const newest = db
      .select({
        bundleId: catalogTable.bundleId,
        place:
          sql<number>`row_number() over (partition by ${catalogTable.canonicalSourceId} order by ${catalogTable.latestDate} desc, ${catalogTable.bundleId})`.as(
            'place'
          )
      })
      .from(catalogTable)
      .innerJoin(
        sourcesTable,
        and(eq(sourcesTable.id, catalogTable.canonicalSourceId), eq(sourcesTable.blocked, false))
      )
      .where(
        and(isNotNull(catalogTable.latestDate), isDatedByNow(options.now), inScope(catalogTable.kinds, options.scope))
      )
      .as('newest')

    return db
      .select(getTableColumns(catalogTable))
      .from(catalogTable)
      .innerJoin(newest, and(eq(newest.bundleId, catalogTable.bundleId), eq(newest.place, 1)))
      .orderBy(desc(catalogTable.latestDate), asc(catalogTable.bundleId))
      .limit(options.limit)
  }
}
