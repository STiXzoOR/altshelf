/** The seam an app's version history is read through. */
import { and, asc, eq } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { type VersionRow, versionsTable } from '../schema/versions.ts'

export const versions = {
  /**
   * Every version this source lists for this app, newest first.
   *
   * Ordered by `position`, the index the feed itself gave them, and never by the version string: publishers use
   * every scheme there is and none of them sorts lexically — "1.10" comes before "1.9" in all of them.
   */
  async forApp(db: Db, sourceId: string, bundleId: string): Promise<VersionRow[]> {
    return db
      .select()
      .from(versionsTable)
      .where(and(eq(versionsTable.sourceId, sourceId), eq(versionsTable.bundleId, bundleId)))
      .orderBy(asc(versionsTable.position))
  }
}
