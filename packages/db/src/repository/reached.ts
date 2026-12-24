import { and, gte, inArray, max } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { fetchLogTable } from '../schema/fetch-log.ts'
import { sourcesTable } from '../schema/sources.ts'

/** How the fetch log words a fetch that was answered with a feed. One that has not changed was read all the same. */
export const REACHED = ['ok', 'unchanged']

/** How long a source may be silent before another's copy is recommended. One bad day changes nothing. */
const SILENCE_MS = 7 * 24 * 60 * 60 * 1000

/**
 * The sources that answered in the week before the last run.
 *
 * The time is the newest attempt in the snapshot: during a run that is the run's own, and a page that reads the file
 * later gets the answer the run did, whatever the date is by then.
 */
export async function reachedLately(db: Db): Promise<ReadonlySet<string>> {
  const newest = await db.select({ at: max(sourcesTable.lastFetchedAt) }).from(sourcesTable)
  const at = newest[0]?.at ?? null
  if (at === null) {
    return new Set()
  }

  const rows = await db
    .selectDistinct({ id: fetchLogTable.sourceId })
    .from(fetchLogTable)
    .where(and(inArray(fetchLogTable.status, REACHED), gte(fetchLogTable.at, new Date(at.getTime() - SILENCE_MS))))

  return new Set(rows.map((row) => row.id))
}
