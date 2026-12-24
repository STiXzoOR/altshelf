import { inArray, max, type SQL, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { fetchLogTable } from '../schema/fetch-log.ts'
import { sourcesTable } from '../schema/sources.ts'

/** How the fetch log words a fetch that was answered with a feed. One that has not changed was read all the same. */
export const REACHED = ['ok', 'unchanged']

/** How long a source may go without an answer before another's copy is recommended. */
const SILENCE_MS = 7 * 24 * 60 * 60 * 1000

/** How often it must have failed since. After a gap in the runs themselves, one failure says nothing about a week. */
const SILENT_FAILURES = 2

/** The newest attempt in the snapshot: the run's own time during a run, and the same answer to a page that reads later. */
const lastRun = sql`(select max(${sourcesTable.lastFetchedAt}) from ${sourcesTable})`

const answeredLately = sql`exists (select 1 from ${fetchLogTable} where ${fetchLogTable.sourceId} = ${sourcesTable.id} and ${inArray(fetchLogTable.status, REACHED)} and ${fetchLogTable.at} >= ${lastRun} - ${SILENCE_MS})`

/** A source that did not answer in the week before the last run, and failed at least twice in a row. */
const silent = sql`(${sourcesTable.consecutiveFailures} >= ${SILENT_FAILURES} and not ${answeredLately})`

/** The rule above, as a column of a source. */
export const isSilent: SQL<boolean> = sql<boolean>`${silent}`.mapWith(Boolean)

/** The same newest attempt, as a date, or `null` in a snapshot no run has written to. */
export async function lastRunAt(db: Db): Promise<Date | null> {
  const rows = await db.select({ at: max(sourcesTable.lastFetchedAt) }).from(sourcesTable)

  return rows[0]?.at ?? null
}

/** The rule above, as the sources it is true of. */
export async function silentSources(db: Db): Promise<ReadonlySet<string>> {
  const rows = await db.select({ id: sourcesTable.id }).from(sourcesTable).where(silent)

  return new Set(rows.map((row) => row.id))
}
