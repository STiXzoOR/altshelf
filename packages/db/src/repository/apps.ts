/** The seam pages read a source's apps through. */
import { and, asc, eq } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { type AppRow, appsTable } from '../schema/apps.ts'
import { inScope, type StoreScope } from './scope.ts'

export const apps = {
  /** A source's listings, by name — the ones a reader's store can install, when there is one (ADR 0043). */
  async forSource(db: Db, sourceId: string, scope?: StoreScope): Promise<AppRow[]> {
    return db
      .select()
      .from(appsTable)
      .where(and(eq(appsTable.sourceId, sourceId), inScope(appsTable.kinds, scope)))
      .orderBy(asc(appsTable.name))
  },

  /** Every bundle id any source carries, once: what a recompute of the whole catalogue is asked for (2026-09-07). */
  async bundleIds(db: Db): Promise<string[]> {
    const rows = await db.selectDistinct({ bundleId: appsTable.bundleId }).from(appsTable)
    return rows.map((row) => row.bundleId)
  },

  async byBundleId(db: Db, sourceId: string, bundleId: string): Promise<AppRow | undefined> {
    const rows = await db
      .select()
      .from(appsTable)
      .where(and(eq(appsTable.sourceId, sourceId), eq(appsTable.bundleId, bundleId)))
      .limit(1)
    return rows[0]
  }
}
