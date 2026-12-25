/** The seam a source's news is read through. */
import { and, asc, eq, isNotNull, isNull, lte, or, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { type AppRow, appsTable } from '../schema/apps.ts'
import { type CatalogRow, catalogTable } from '../schema/catalog.ts'
import { type NewsRow, newsTable } from '../schema/news.ts'
import { type SourceRow, sourcesTable } from '../schema/sources.ts'
import { decidedCategory } from './decided-category.ts'
import { catalogLabels, isMatureSource } from './listing-labels.ts'
import { inScope, isInScope, overlaps, type StoreScope } from './scope.ts'
import { sourceColumns } from './source-columns.ts'
import { trustOrder } from './sources.ts'
import { tierOrder } from './vouched.ts'

/** A news item, and whether a reader has to ask for its picture. */
export interface LabelledNews extends NewsRow {
  /** Its source is mature, or the app it names is, whichever store the reader has. */
  isMature: boolean
}

/** A news item and the source that published it, which is what the hub's `/news` shows beside every card. */
export interface NewsWithSource extends LabelledNews {
  sourceSlug: string
  /** Null until a run has read the feed; the page falls back to the slug, which is permanent and readable. */
  sourceName: string | null
  /** The source itself, so a card without a picture can stand the source's icon on the tint (2026-09-07). */
  source: SourceRow
  /** The app the item names, as the same source lists it and with the category the hub decided; null when it names none or one the source lacks. */
  app: AppRow | null
}

/** One item for its own page. */
export interface NewsStory extends NewsWithSource {
  /** The catalogue's row of the app, where the store can install the recommended copy and not this source's. */
  recommended: CatalogRow | null
  /** The catalogue's row of the app whatever the store, which says whether its icon is covered; `null` without one. */
  known: CatalogRow | null
}

/** Which source's item a story is, of all that carry it. */
export interface StoryOrigin {
  sourceSlug: string
  identifier: string
}

/** A source with news, and the day of its newest; `null` where every item is pinned or undated. */
export interface SourceNewest {
  sourceSlug: string
  date: Date | null
}

/** A story where it is first, and the day its feed gives it. */
export interface DatedStory extends StoryOrigin {
  date: Date | null
}

export interface RecentOptions {
  /** Each source's newest item alone, for a shelf that a source with much to say would otherwise fill. */
  isOnePerSource?: boolean
}

/** Both tables an item's row is judged by. The catalogue's row is the named app's, and most items have none. */
const isMature = (source: SourceRow, app: CatalogRow | null): boolean =>
  isMatureSource(source) || (app !== null && catalogLabels(app).includes('mature'))

interface JoinedRow {
  item: NewsRow
  source: SourceRow
  app: AppRow | null
  category: string | null
  known: CatalogRow | null
}

const toNewsWithSource = (row: JoinedRow): NewsWithSource => ({
  ...row.item,
  isMature: isMature(row.source, row.known),
  sourceSlug: row.source.slug,
  sourceName: row.source.name,
  source: row.source,
  app: row.app === null ? null : { ...row.app, category: row.category }
})

const JOINED = {
  item: newsTable,
  source: sourceColumns,
  app: appsTable,
  category: decidedCategory,
  known: catalogTable
}

/** The app an item names, as the same source lists it, where the reader's store can install it. */
const isNamedApp = (scope: StoreScope | undefined) =>
  and(
    eq(appsTable.sourceId, newsTable.sourceId),
    eq(appsTable.bundleId, newsTable.appBundleId),
    inScope(appsTable.kinds, scope)
  )

/** Which copy of a story this is, of all that carry its title on its date, in the order sources are asked. */
const placeAmongCopies =
  sql<number>`rank() over (partition by ${newsTable.title}, ${newsTable.date} order by ${tierOrder}, ${trustOrder}, ${sourcesTable.slug})`.as(
    'place'
  )

export const news = {
  /**
   * A source's news, newest first.
   *
   * An undated item sorts last rather than first, which SQLite would do in a descending order: an item the feed
   * gave no date would otherwise sit above today's announcement, which reads as the newest thing there is.
   */
  async forSource(db: Db, sourceId: string): Promise<LabelledNews[]> {
    const rows = await db
      .select({ item: newsTable, source: sourceColumns, known: catalogTable })
      .from(newsTable)
      .innerJoin(sourcesTable, eq(sourcesTable.id, newsTable.sourceId))
      .leftJoin(catalogTable, eq(catalogTable.bundleId, newsTable.appBundleId))
      .where(eq(newsTable.sourceId, sourceId))
      .orderBy(sql`${newsTable.date} is null, ${newsTable.date} desc`)

    return rows.map((row) => ({ ...row.item, isMature: isMature(row.source, row.known) }))
  },

  /**
   * One item, by its source's slug and the feed's own identifier, which is what its page's address holds.
   *
   * A pinned item is here though `recent` leaves it out: its source's own news leads to it.
   */
  async bySlug(db: Db, slug: string, identifier: string, scope?: StoreScope): Promise<NewsStory | undefined> {
    const rows = await db
      .select(JOINED)
      .from(newsTable)
      .innerJoin(sourcesTable, and(eq(sourcesTable.id, newsTable.sourceId), eq(sourcesTable.blocked, false)))
      .leftJoin(appsTable, isNamedApp(scope))
      .leftJoin(catalogTable, eq(catalogTable.bundleId, newsTable.appBundleId))
      .where(and(eq(sourcesTable.slug, slug), eq(newsTable.identifier, identifier)))
      .limit(1)

    return rows.map((row) => ({
      ...toNewsWithSource(row),
      known: row.known,
      recommended: row.app === null && row.known !== null && isInScope(row.known.kinds, scope) ? row.known : null
    }))[0]
  },

  /**
   * Where a story is first: at the source `recent` credits, of all that carry the same title on the same date. For every
   * store, because a page has one address whatever store its reader has.
   */
  async original(db: Db, item: NewsWithSource): Promise<StoryOrigin> {
    const own = { sourceSlug: item.sourceSlug, identifier: item.identifier }
    if (item.title === null) {
      return own
    }

    const [first] = await db
      .select({ sourceSlug: sourcesTable.slug, identifier: newsTable.identifier })
      .from(newsTable)
      .innerJoin(sourcesTable, and(eq(sourcesTable.id, newsTable.sourceId), eq(sourcesTable.blocked, false)))
      .where(
        and(
          eq(newsTable.title, item.title),
          item.date === null ? isNull(newsTable.date) : eq(newsTable.date, item.date)
        )
      )
      .orderBy(tierOrder, trustOrder, asc(sourcesTable.slug), asc(newsTable.identifier))
      .limit(1)

    // A source's own two items are never one.
    return first === undefined || first.sourceSlug === own.sourceSlug ? own : first
  },

  /** Every source that has news, and when its newest item came out: the sitemap's read. A pinned one has no such day. */
  async newestOfEach(db: Db, now: Date | null): Promise<SourceNewest[]> {
    const published =
      now === null ? newsTable.date : sql`case when ${lte(newsTable.date, now)} then ${newsTable.date} end`

    return db
      .select({ sourceSlug: sourcesTable.slug, date: sql<Date | null>`max(${published})`.mapWith(newsTable.date) })
      .from(newsTable)
      .innerJoin(sourcesTable, and(eq(sourcesTable.id, newsTable.sourceId), eq(sourcesTable.blocked, false)))
      .where(isNotNull(newsTable.title))
      .groupBy(sourcesTable.slug)
      .orderBy(asc(sourcesTable.slug))
  },

  /** Every story once, where `original` says it is first: the sitemap's read. By source, then as the feed calls it. */
  async originals(db: Db): Promise<DatedStory[]> {
    const copies = db
      .select({
        sourceSlug: sourcesTable.slug,
        identifier: newsTable.identifier,
        date: newsTable.date,
        place: placeAmongCopies
      })
      .from(newsTable)
      .innerJoin(sourcesTable, and(eq(sourcesTable.id, newsTable.sourceId), eq(sourcesTable.blocked, false)))
      .where(isNotNull(newsTable.title))
      .as('copies')

    return db
      .select({ sourceSlug: copies.sourceSlug, identifier: copies.identifier, date: copies.date })
      .from(copies)
      .where(eq(copies.place, 1))
      .orderBy(asc(copies.sourceSlug), asc(copies.identifier))
  },

  /**
   * The catalogue's news, newest first, across every source.
   *
   * The join to `sources` is the rule rather than a convenience: it carries the slug the card links to, and it
   * filters `blocked`, so a source that asked to be removed cannot keep publishing onto the hub's front page.
   * The join to `apps` is the lockup under the card (§19.7): the item names a bundle id, and only the same
   * source's listing of it is the app the item is about. Under a reader's store (ADR 0043) an item is kept when its
   * source has something the store can install, and the app is named only when the store can install it — the
   * scope sits in the join, so an uninstallable app leaves the chin empty rather than filling it with a lie.
   *
   * An item a mirror repeats, with the same title and the same date, is shown once, from the source that is asked first
   * where AltShelf chooses (CONTEXT.md, Vouched for), then from the one a reviewer trusts most. A source's own two items are never one.
   *
   * `now` is when the catalogue was last indexed, because a page is kept long after it is rendered (ADR 0048). Only a
   * catalogue no run has indexed has none, and then it is the moment of the read.
   */
  async recent(
    db: Db,
    limit: number,
    scope?: StoreScope,
    now: Date = new Date(),
    options: RecentOptions = {}
  ): Promise<NewsWithSource[]> {
    const installable =
      scope === undefined
        ? undefined
        : sql`exists (select 1 from ${appsTable} where ${appsTable.sourceId} = ${sourcesTable.id} and ${overlaps(appsTable.kinds, scope.kinds)})`

    // An item the feed dates after now is pinned (CONTEXT.md): it leads its own source's news and stays out of
    // this feed, where a date in 2050 would sit first forever.
    const notPinned = or(isNull(newsTable.date), lte(newsTable.date, now))

    const copies = db
      .select({
        sourceId: newsTable.sourceId,
        identifier: newsTable.identifier,
        date: newsTable.date,
        place: placeAmongCopies
      })
      .from(newsTable)
      .innerJoin(sourcesTable, and(eq(sourcesTable.id, newsTable.sourceId), eq(sourcesTable.blocked, false)))
      .where(and(notPinned, installable))
      .as('copies')

    // Counted over what is left of the copies: a mirror's newest may be another source's story.
    const stories = db
      .select({
        sourceId: copies.sourceId,
        identifier: copies.identifier,
        turn: sql<number>`row_number() over (partition by ${copies.sourceId} order by ${copies.date} is null, ${copies.date} desc, ${copies.identifier})`.as(
          'turn'
        )
      })
      .from(copies)
      .where(eq(copies.place, 1))
      .as('stories')

    const rows = await db
      .select(JOINED)
      .from(newsTable)
      .innerJoin(
        stories,
        and(
          eq(stories.sourceId, newsTable.sourceId),
          eq(stories.identifier, newsTable.identifier),
          options.isOnePerSource === true ? eq(stories.turn, 1) : undefined
        )
      )
      .innerJoin(sourcesTable, eq(sourcesTable.id, newsTable.sourceId))
      .leftJoin(appsTable, isNamedApp(scope))
      .leftJoin(catalogTable, eq(catalogTable.bundleId, newsTable.appBundleId))
      .orderBy(sql`${newsTable.date} is null, ${newsTable.date} desc`)
      .limit(limit)

    return rows.map(toNewsWithSource)
  }
}
