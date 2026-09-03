/** The seam pages read a source's apps through. */
import { and, asc, eq } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { type AppRow, appsTable } from '../schema/apps.ts'

export const apps = {
  async forSource(db: Db, sourceId: string): Promise<AppRow[]> {
    return db.select().from(appsTable).where(eq(appsTable.sourceId, sourceId)).orderBy(asc(appsTable.name))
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
