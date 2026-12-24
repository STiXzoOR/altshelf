/** The seam an app's version history is read through. */
import { and, asc, eq } from 'drizzle-orm'
import { versionKind } from '@altshelf/core/kinds'
import type { Db } from '../database.ts'
import { type VersionRow, versionsTable } from '../schema/versions.ts'

/**
 * The address of a version's archive, or `null` when the version is not one: a PAL version's address is a directory
 * only AltStore PAL reads, and an address that says nothing is not worth offering as a file.
 *
 * Read off the address as well as the `kind` column, which holds what the feed said, or what its app or the rest of it
 * settled where the address leaves it open (`settleKinds`), and is empty for most.
 */
export function archiveUrl(row: Pick<VersionRow, 'assetUrls' | 'downloadUrl' | 'kind'>): string | null {
  const kind = versionKind({ kind: row.kind, downloadURL: row.downloadUrl, assetURLs: row.assetUrls ?? undefined })
  return kind === 'ipa' ? row.downloadUrl : null
}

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
