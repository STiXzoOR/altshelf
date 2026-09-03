/**
 * The seam pages read sources through.
 *
 * Two rules live here rather than in a caller, because every caller needs them and the one that forgets is a bug
 * rather than a slower page. A blocked source is invisible: `blocked` is how a source that asked to be removed is
 * removed, and a page that queried the table directly would still render it. And a blocked source is never due —
 * fetching it would mean asking a publisher who requested removal for their feed every six hours.
 */
import { and, asc, eq, isNull, lte, or } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { type SourceRow, sourcesTable } from '../schema/sources.ts'

const visible = eq(sourcesTable.blocked, false)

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
