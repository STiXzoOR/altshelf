/** When a source that can no longer be read was last read, for the line that says so. */
import type { Db } from '@altshelf/db/database'
import { sources } from '@altshelf/db/repository/sources'
import type { SourceRow } from '@altshelf/db/schema/sources'

/** Nothing for a source that is read as it should be, and nothing for one that never was. An ISO instant. */
export async function lastReachedOf(db: Db, source: Pick<SourceRow, 'id' | 'status'>): Promise<string | undefined> {
  return source.status === 'ok' ? undefined : (await sources.lastReachedAt(db, source.id))?.toISOString()
}
