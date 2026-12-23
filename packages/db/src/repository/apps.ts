/**
 * The seam pages read a source's apps through.
 *
 * The rows come back with the category the hub decided in place of the one the feed declared (`decided-category.ts`).
 */
import { and, asc, eq } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { type AppRow, appsTable } from '../schema/apps.ts'
import { catalogTable } from '../schema/catalog.ts'
import { decidedCategory } from './decided-category.ts'
import { inScope, type StoreScope } from './scope.ts'

export const apps = {
  /** A source's listings, by name — the ones a reader's store can install, when there is one (ADR 0043). */
  async forSource(db: Db, sourceId: string, scope?: StoreScope): Promise<AppRow[]> {
    const rows = await db
      .select({ app: appsTable, category: decidedCategory })
      .from(appsTable)
      .leftJoin(catalogTable, eq(catalogTable.bundleId, appsTable.bundleId))
      .where(and(eq(appsTable.sourceId, sourceId), inScope(appsTable.kinds, scope)))
      .orderBy(asc(appsTable.name))
    return rows.map((row) => Object.assign(row.app, { category: row.category }))
  },

  /** Every bundle id any source carries, once: what a recompute of the whole catalogue is asked for (2026-09-07). */
  async bundleIds(db: Db): Promise<string[]> {
    const rows = await db.selectDistinct({ bundleId: appsTable.bundleId }).from(appsTable)
    return rows.map((row) => row.bundleId)
  },

  async byBundleId(db: Db, sourceId: string, bundleId: string): Promise<AppRow | undefined> {
    const rows = await db
      .select({ app: appsTable, category: decidedCategory })
      .from(appsTable)
      .leftJoin(catalogTable, eq(catalogTable.bundleId, appsTable.bundleId))
      .where(and(eq(appsTable.sourceId, sourceId), eq(appsTable.bundleId, bundleId)))
      .limit(1)
    const row = rows[0]
    return row === undefined ? undefined : { ...row.app, category: row.category }
  }
}
