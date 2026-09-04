/**
 * The seam pages read sources through.
 *
 * Two rules live here rather than in a caller, because every caller needs them and the one that forgets is a bug
 * rather than a slower page. A blocked source is invisible: `blocked` is how a source that asked to be removed is
 * removed, and a page that queried the table directly would still render it. And a blocked source is never due —
 * fetching it would mean asking a publisher who requested removal for their feed every six hours.
 */
import { and, asc, eq, isNull, lte, or, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import type { trustEnum } from '../schema/enums.ts'
import { type SourceRow, sourcesTable } from '../schema/sources.ts'

const visible = eq(sourcesTable.blocked, false)

/** What a reviewer decided about who publishes a source, as the column's own closed set. */
export type Trust = (typeof trustEnum.enumValues)[number]

/** What the directory is asked for: one page of it, optionally narrowed to one trust level. */
export interface DirectoryOptions {
  trust?: Trust
  limit: number
  offset: number
}

/** The same narrowing, without the page. */
export type DirectoryFilter = Omit<DirectoryOptions, 'limit' | 'offset'>

const directoryWhere = (filter: DirectoryFilter) =>
  filter.trust === undefined ? visible : and(visible, eq(sourcesTable.trust, filter.trust))

/**
 * Trust as a number, in SQL.
 *
 * The column is an enum whose alphabetical order is wrong — `community` before `official` — and Postgres orders an
 * enum by its declaration order, which is right but silent. Written out so the ordering is readable here rather
 * than inferred from a migration.
 */
const trustOrder = sql`case ${sourcesTable.trust}
  when 'official' then 0 when 'developer' then 1 when 'community' then 2 else 3 end`

export const sources = {
  async bySlug(db: Db, slug: string): Promise<SourceRow | undefined> {
    const rows = await db
      .select()
      .from(sourcesTable)
      .where(and(eq(sourcesTable.slug, slug), visible))
      .limit(1)
    return rows[0]
  },

  async byId(db: Db, id: string): Promise<SourceRow | undefined> {
    const rows = await db
      .select()
      .from(sourcesTable)
      .where(and(eq(sourcesTable.id, id), visible))
      .limit(1)
    return rows[0]
  },

  async all(db: Db): Promise<SourceRow[]> {
    return db.select().from(sourcesTable).where(visible).orderBy(asc(sourcesTable.slug))
  },

  /**
   * One page of the sources directory, the reviewed ones first.
   *
   * Trust leads because it is what the page is sorted on for a reader deciding what to install from; the slug
   * breaks the tie so the order is stable between two requests and a paged directory does not repeat a row.
   */
  async directory(db: Db, options: DirectoryOptions): Promise<SourceRow[]> {
    return db
      .select()
      .from(sourcesTable)
      .where(directoryWhere(options))
      .orderBy(trustOrder, asc(sourcesTable.slug))
      .limit(options.limit)
      .offset(options.offset)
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
      .orderBy(sql`${sourcesTable.lastFetchedAt} desc nulls last`)
      .limit(1)

    return rows[0]?.at ?? null
  },

  /** How many rows `directory` would list in total. A count is a different query from a page of rows. */
  async directoryTotal(db: Db, filter: DirectoryFilter): Promise<number> {
    const rows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(sourcesTable)
      .where(directoryWhere(filter))

    return rows[0]?.count ?? 0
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
