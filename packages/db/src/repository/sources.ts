/**
 * The seam pages read sources through.
 *
 * Two rules live here rather than in a caller, because every caller needs them and the one that forgets is a bug
 * rather than a slower page. A blocked source is invisible: `blocked` is how a source that asked to be removed is
 * removed, and a page that queried the table directly would still render it. And a blocked source is never due —
 * fetching it would mean asking a publisher who requested removal for their feed on every tick.
 */
import { and, asc, desc, eq, inArray, isNull, lte, notInArray, or, type SQL, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { appsTable } from '../schema/apps.ts'
import { catalogTable } from '../schema/catalog.ts'
import type { Flag, Trust as TrustValue } from '../schema/enums.ts'
import { fetchLogTable } from '../schema/fetch-log.ts'
import { type SourceRow, sourcesTable } from '../schema/sources.ts'
import { fold } from '../snapshot/fold.ts'
import { changedAt } from './changed.ts'
import { decidedCategory } from './decided-category.ts'
import { isMatureSource } from './listing-labels.ts'
import { isSilent, REACHED } from './reached.ts'
import { inScope, overlaps, type StoreScope } from './scope.ts'
import { termsOf } from './similar.ts'
import { sourceColumns } from './source-columns.ts'
import { firstOfEach, readAs } from './source-name.ts'
import { inTiers, tierOrder } from './vouched.ts'

const visible = eq(sourcesTable.blocked, false)

/** What a reviewer decided about who publishes a source, as the column's own closed set. */
export type Trust = TrustValue

/**
 * What the directory is asked for: one page of it, optionally narrowed to one trust level, and to the sources with
 * something a reader's store can install (ADR 0043), which is what `kinds` names.
 */
export interface DirectoryOptions {
  trust?: Trust
  /** Words that a source's name or line has to hold, in any order. */
  query?: string
  kinds?: readonly string[]
  /** A store's own, then those a store vouches for, then the rest, for a directory nobody has narrowed. */
  isTiered?: boolean
  limit: number
  offset: number
}

/** The same narrowing, without the page. */
export type DirectoryFilter = Omit<DirectoryOptions, 'isTiered' | 'limit' | 'offset'>

/** What a search over the sources asks for. */
export interface SourceSearchOptions {
  kinds?: readonly string[]
  limit: number
}

/** The first sources a search found, and how many there are. */
export interface SourceSearchPage {
  rows: SourceRow[]
  total: number
}

/**
 * How many of a source's listings a store can install: the count `app_count` would be if the feed held only them.
 * A correlated subquery rather than a join and a group, so the row keeps every column a page reads.
 */
const scopedCount = (scope: StoreScope) =>
  sql<number>`(select count(*) from ${appsTable} where ${appsTable.sourceId} = ${sourcesTable.id} and ${overlaps(appsTable.kinds, scope.kinds)})`

const scopeOf = (filter: DirectoryFilter): StoreScope | undefined =>
  filter.kinds === undefined ? undefined : { kinds: filter.kinds }

/** A name or a line holds it. `instr` and not `like`, so a `%` is a character. */
const holds = (word: string): SQL =>
  sql`instr(fold(coalesce(${sourcesTable.name}, ${sourcesTable.slug}) || ' ' || coalesce(${sourcesTable.subtitle}, '')), ${word}) > 0`

const directoryWhere = (filter: DirectoryFilter) => {
  const scope = scopeOf(filter)
  const words = fold(filter.query ?? '')
    .split(/\s+/)
    .filter(Boolean)
  return and(
    visible,
    filter.trust === undefined ? undefined : eq(sourcesTable.trust, filter.trust),
    scope === undefined ? undefined : sql`${scopedCount(scope)} > 0`,
    ...words.map(holds)
  )
}

/**
 * Trust as a number, in SQL.
 *
 * The column is an enum whose alphabetical order is wrong — `community` before `official` — and Postgres orders an
 * enum by its declaration order, which is right but silent. Written out so the ordering is readable here rather
 * than inferred from a migration.
 */
export const trustOrder = sql`case ${sourcesTable.trust}
  when 'official' then 0 when 'developer' then 1 when 'community' then 2 else 3 end`

/**
 * The directory's order and the top shelf's, which are one order (§19.7).
 *
 * A source with something in it before one with nothing; a reachable one before one that is failing; then how much
 * it carries, then what a reviewer decided, then the slug so two requests agree. An offline source with forty apps
 * still outranks an online one with none: a reader is here for apps, and health is a dot beside the name.
 */
const healthOrder = sql`case ${sourcesTable.status} when 'ok' then 0 else 1 end`
const rankedBy = (count: SQL | typeof sourcesTable.appCount) => [
  sql`case when ${count} > 0 then 0 else 1 end`,
  healthOrder,
  desc(count),
  trustOrder,
  asc(sourcesTable.slug)
]
const ranked = rankedBy(sourcesTable.appCount)

/**
 * The whole directory's order: a store's own, those a store vouches for, the rest (`tierOrder`), each by how much it
 * carries. One with nothing in it, which one never read is too, is the last of all, and the last of the official ones,
 * which the page has in a group of their own. Whether it answered last time is said on its row and moves it nowhere.
 */
const tieredBy = (count: SQL | typeof sourcesTable.appCount) => [
  sql`case ${sourcesTable.trust} when 'official' then 0 else 1 end`,
  sql`case when ${count} > 0 then 0 else 1 end`,
  tierOrder,
  desc(count),
  trustOrder,
  asc(sourcesTable.slug)
]

/** A source's columns with its count replaced by what the store can install, so a page reads one shape. */
const scopedColumns = (scope: StoreScope) => ({ ...sourceColumns, appCount: scopedCount(scope) })

/** One source by its slug, with what only its own page asks. */
export interface SourceDetailRow extends SourceWithContents {
  /** The newest day it shows a sign of life. */
  changedAt: Date | null
  /** Whether it has stopped answering, by the rule the recommended copy goes by. */
  isSilent: boolean
}

const holdsApp = (condition: SQL) =>
  sql`exists (select 1 from ${appsTable} where ${appsTable.sourceId} = ${sourcesTable.id} and ${condition})`.mapWith(
    Boolean
  )

/**
 * An app with a marketplace identifier, or one that installs as PAL.
 *
 * The identifier is what the clients ask for. The kind stands in for it in a row written before identifiers were kept,
 * which is every row until its feed is read again, and a source that no longer answers keeps such rows. The rule bends
 * only for a PAL app whose feed gives it no identifier, which PAL would refuse: no known feed has one.
 */
const isPalApp = sql`(${appsTable.marketplaceId} is not null or ${overlaps(appsTable.kinds, ['pal'])})`

/** What else is in a source, in a query that has `sources` in it. */
export const sourceContents = {
  hasPalApp: holdsApp(isPalApp),
  hasOtherApp: holdsApp(sql`not ${isPalApp}`)
}

/** A source, and what else is in it, which decides the stores that refuse it. */
export interface SourceWithContents extends SourceRow {
  /** Whether any app in it carries a marketplace identifier. */
  hasPalApp: boolean
  /** Whether any app in it carries none. With the other, it decides which stores refuse the whole source. */
  hasOtherApp: boolean
}

/** What a search engine is told of a source. */
export interface SourceChange {
  slug: string
  appCount: number
  changedAt: Date | null
}

/** A source, and when it last answered with something that could be read. */
export interface ReachedSource {
  source: SourceRow
  lastReachedAt: Date | null
}

/** An app as its feed names it: which one it is, and who the feed says made it. */
export interface FlagReviewApp {
  bundleId: string
  developer: string | null
}

/** What a flag suggestion may be drawn from. */
export interface FlagReviewSource {
  slug: string
  trust: Trust
  /** What a reviewer has already decided. */
  flags: readonly Flag[]
  /** What the feed says of itself. */
  feedNsfw: boolean
  apps: readonly FlagReviewApp[]
}

/**
 * The sources a reader is offered first, from the directory's order: a working one before a failing one, then by whose
 * word stands for them, and each name once, because two rows that read the same look like a mistake. A mature source is
 * not offered, and neither is one without a name.
 */
function offered(rows: readonly SourceRow[], limit: number): SourceRow[] {
  const eligible = rows.filter((source) => (source.name?.trim() ?? '') !== '' && !isMatureSource(source))
  const isWorking = (source: SourceRow): boolean => source.status === 'ok'
  const inOrder = [eligible.filter(isWorking), eligible.filter((source) => !isWorking(source))].flatMap((group) =>
    inTiers(group, (source) => source).flat()
  )

  return firstOfEach(inOrder, readAs).slice(0, limit)
}

export const sources = {
  async bySlug(db: Db, slug: string): Promise<SourceDetailRow | undefined> {
    const rows = await db
      .select({ ...sourceColumns, ...sourceContents, changedAt, isSilent })
      .from(sourcesTable)
      .where(and(eq(sourcesTable.slug, slug), visible))
      .limit(1)
    return rows[0]
  },

  /** Every visible source with the newest day it shows a sign of life, for a search engine. */
  async changes(db: Db): Promise<SourceChange[]> {
    return db
      .select({ slug: sourcesTable.slug, appCount: sourcesTable.appCount, changedAt })
      .from(sourcesTable)
      .where(visible)
      .orderBy(asc(sourcesTable.slug))
  },

  async byId(db: Db, id: string): Promise<SourceRow | undefined> {
    const rows = await db
      .select(sourceColumns)
      .from(sourcesTable)
      .where(and(eq(sourcesTable.id, id), visible))
      .limit(1)
    return rows[0]
  },

  async all(db: Db): Promise<SourceRow[]> {
    return db.select(sourceColumns).from(sourcesTable).where(visible).orderBy(asc(sourcesTable.slug))
  },

  async withContents(db: Db): Promise<SourceWithContents[]> {
    return db
      .select({ ...sourceColumns, ...sourceContents })
      .from(sourcesTable)
      .where(visible)
      .orderBy(asc(sourcesTable.slug))
  },

  /**
   * One page of the sources directory, in one of the two orders above.
   *
   * The slug breaks the last tie so the order is stable between two requests and a paged directory does not repeat
   * a row.
   */
  async directory(db: Db, options: DirectoryOptions): Promise<SourceRow[]> {
    const scope = scopeOf(options)
    const orderBy = options.isTiered === true ? tieredBy : rankedBy
    if (scope === undefined) {
      return db
        .select(sourceColumns)
        .from(sourcesTable)
        .where(directoryWhere(options))
        .orderBy(...orderBy(sourcesTable.appCount))
        .limit(options.limit)
        .offset(options.offset)
    }

    return db
      .select(scopedColumns(scope))
      .from(sourcesTable)
      .where(directoryWhere(options))
      .orderBy(...orderBy(scopedCount(scope)))
      .limit(options.limit)
      .offset(options.offset)
  },

  /**
   * The sources whose name or line holds what a reader typed: the one named by it, then those whose names begin with it,
   * then the directory's order. `instr` and not `like`, so a `%` is a character.
   */
  async search(db: Db, query: string, options: SourceSearchOptions): Promise<SourceSearchPage> {
    const words = termsOf(fold(query))
    const typed = words.join(' ')
    if (typed === '') {
      return { rows: [], total: 0 }
    }

    const scope = options.kinds === undefined ? undefined : { kinds: options.kinds }
    const name = sql`fold(coalesce(${sourcesTable.name}, ${sourcesTable.slug}))`
    const where = and(
      directoryWhere(options.kinds === undefined ? {} : { kinds: options.kinds }),
      // Every word in either, in any order. A part of a word is enough: "store" finds AltStore, and "sti" STiX.
      ...words.map((word) =>
        or(sql`instr(${name}, ${word}) > 0`, sql`instr(fold(${sourcesTable.subtitle}), ${word}) > 0`)
      )
    )
    const [rows, counted] = await Promise.all([
      db
        .select(scope === undefined ? sourceColumns : scopedColumns(scope))
        .from(sourcesTable)
        .where(where)
        .orderBy(
          sql`${name} = ${typed} desc`,
          sql`instr(${name}, ${typed}) = 1 desc`,
          sql`instr(' ' || ${name}, ${` ${typed}`}) > 0 desc`,
          sql`instr(${name}, ${typed}) > 0 desc`,
          ...(scope === undefined ? ranked : rankedBy(scopedCount(scope)))
        )
        .limit(options.limit),
      db
        .select({ count: sql<number>`count(*)` })
        .from(sourcesTable)
        .where(where)
    ])

    return { rows, total: counted[0]?.count ?? 0 }
  },

  /**
   * The sources to start with, over those that have something to show: `offered` from the directory's order; or, for a
   * category page, by how many apps each carries in that category — counted from the listings, since the row's count is the whole feed's
   * — and only those that carry any there. Under a reader's store both count only what it can install, and the
   * row's count is that number. `except` leaves sources out by id, before they are counted to the limit.
   */
  async top(
    db: Db,
    limit: number,
    category?: string,
    scope?: StoreScope,
    except: readonly string[] = []
  ): Promise<SourceRow[]> {
    const listable = and(visible, notInArray(sourcesTable.id, [...except]))
    if (scope === undefined) {
      if (category === undefined) {
        const listed = await db
          .select(sourceColumns)
          .from(sourcesTable)
          .where(and(listable, sql`${sourcesTable.appCount} > 0`))
          .orderBy(...ranked)

        return offered(listed, limit)
      }

      const rows = await db
        .select({ row: sourceColumns })
        .from(sourcesTable)
        .innerJoin(appsTable, eq(appsTable.sourceId, sourcesTable.id))
        .leftJoin(catalogTable, eq(catalogTable.bundleId, appsTable.bundleId))
        .where(and(listable, eq(decidedCategory, category)))
        .groupBy(sourcesTable.id)
        .orderBy(sql`count(*) desc`, ...ranked)
        .limit(limit)

      return rows.map((entry) => entry.row)
    }

    const count = scopedCount(scope)
    if (category === undefined) {
      const listed = await db
        .select(scopedColumns(scope))
        .from(sourcesTable)
        .where(and(listable, sql`${count} > 0`))
        .orderBy(...rankedBy(count))

      return offered(listed, limit)
    }

    // Grouped by the source's key, so its other columns and the correlated count are legal to select.
    const rows = await db
      .select(scopedColumns(scope))
      .from(sourcesTable)
      .innerJoin(appsTable, eq(appsTable.sourceId, sourcesTable.id))
      .leftJoin(catalogTable, eq(catalogTable.bundleId, appsTable.bundleId))
      .where(and(listable, eq(decidedCategory, category), inScope(appsTable.kinds, scope)))
      .groupBy(sourcesTable.id)
      .orderBy(sql`count(*) desc`, ...rankedBy(count))
      .limit(limit)

    return rows
  },

  /**
   * When a run last read any feed successfully.
   *
   * `null` on a deployment nothing has indexed yet, which is a fresh database rather than a broken one — the
   * health route reports the difference rather than guessing at it.
   */
  async lastIndexedAt(db: Db): Promise<Date | null> {
    const rows = await db
      .select({ at: sourcesTable.lastFetchedAt })
      .from(sourcesTable)
      .where(and(visible, eq(sourcesTable.status, 'ok')))
      .orderBy(sql`${sourcesTable.lastFetchedAt} is null, ${sourcesTable.lastFetchedAt} desc`)
      .limit(1)

    return rows[0]?.at ?? null
  },

  /**
   * Every visible source with the newest fetch that worked, in the slug's order. `last_fetched_at` is the newest attempt,
   * whatever came of it.
   */
  async withLastReached(db: Db): Promise<ReachedSource[]> {
    // The log grows by a row for each source a day, so it is read from the newest until one worked, and no further.
    const newest = db
      .select({ at: fetchLogTable.at })
      .from(fetchLogTable)
      .where(and(eq(fetchLogTable.sourceId, sourcesTable.id), inArray(fetchLogTable.status, REACHED)))
      .orderBy(desc(fetchLogTable.at))
      .limit(1)

    return db
      .select({ source: sourceColumns, lastReachedAt: sql<Date | null>`(${newest})`.mapWith(fetchLogTable.at) })
      .from(sourcesTable)
      .where(visible)
      .orderBy(asc(sourcesTable.slug))
  },

  /** When one source last answered with something that could be read, which its newest attempt may not have. */
  async lastReachedAt(db: Db, sourceId: string): Promise<Date | null> {
    const rows = await db
      .select({ at: fetchLogTable.at })
      .from(fetchLogTable)
      .where(and(eq(fetchLogTable.sourceId, sourceId), inArray(fetchLogTable.status, REACHED)))
      .orderBy(desc(fetchLogTable.at))
      .limit(1)

    return rows[0]?.at ?? null
  },

  /** How many rows `directory` would list in total. A count is a different query from a page of rows. */
  async directoryTotal(db: Db, filter: DirectoryFilter): Promise<number> {
    const rows = await db
      .select({ count: sql<number>`count(*)` })
      .from(sourcesTable)
      .where(directoryWhere(filter))

    return rows[0]?.count ?? 0
  },

  /** Every visible source with its apps, in a stable order, for the flags the indexer proposes (ADR 0001). */
  async forFlagReview(db: Db): Promise<FlagReviewSource[]> {
    const rows = await db
      .select({
        id: sourcesTable.id,
        slug: sourcesTable.slug,
        trust: sourcesTable.trust,
        flags: sourcesTable.flags,
        feedNsfw: sourcesTable.feedNsfw
      })
      .from(sourcesTable)
      .where(visible)
      .orderBy(asc(sourcesTable.slug))
    const listed = await db
      .select({ sourceId: appsTable.sourceId, bundleId: appsTable.bundleId, developer: appsTable.developer })
      .from(appsTable)
      .orderBy(asc(appsTable.bundleId))

    const appsOf = new Map<string, FlagReviewApp[]>(rows.map((row) => [row.id, []]))
    for (const app of listed) {
      appsOf.get(app.sourceId)?.push({ bundleId: app.bundleId, developer: app.developer })
    }

    return rows.map((row) => ({
      slug: row.slug,
      trust: row.trust,
      flags: row.flags,
      feedNsfw: row.feedNsfw,
      apps: appsOf.get(row.id) ?? []
    }))
  },

  /**
   * The sources a run should fetch now, most overdue first.
   *
   * A null `next_fetch_at` means never fetched, which is due: a source merged into the registry this morning should
   * be indexed on the next tick rather than waiting for a schedule it has never been on.
   */
  async due(db: Db, now: Date, limit: number): Promise<SourceRow[]> {
    return db
      .select()
      .from(sourcesTable)
      .where(and(visible, or(isNull(sourcesTable.nextFetchAt), lte(sourcesTable.nextFetchAt, now))))
      .orderBy(asc(sourcesTable.nextFetchAt))
      .limit(limit)
  }
}

/**
 * Every source a run should consider, blocked ones included.
 *
 * Separate from `all` because the indexer needs a different set from a page: it wants the blocked rows too, so it
 * can see them and skip them deliberately rather than silently never knowing they exist.
 */
export async function forIndexing(db: Db): Promise<SourceRow[]> {
  return db.select().from(sourcesTable).orderBy(asc(sourcesTable.slug))
}
