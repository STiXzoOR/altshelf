import { and, inArray, lt, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { REACHED } from '../repository/reached.ts'
import { fetchLogTable } from '../schema/fetch-log.ts'

const KEPT_MS = 90 * 24 * 60 * 60 * 1000

/**
 * Drops what the fetch log says of more than ninety days ago. It gains a row for each source a day, and every deployment
 * carries it.
 *
 * Each source's newest answer stays however old it is, because it is what a page says the source last answered on.
 */
export async function pruneFetchLog(db: Db, now: Date): Promise<void> {
  const isNewestAnswer = sql`${fetchLogTable.id} = (select newest.id from ${fetchLogTable} as newest where newest.source_id = ${fetchLogTable.sourceId} and ${inArray(sql`newest.status`, REACHED)} order by newest.at desc limit 1)`

  await db
    .delete(fetchLogTable)
    .where(and(lt(fetchLogTable.at, new Date(now.getTime() - KEPT_MS)), sql`not coalesce(${isNewestAnswer}, 0)`))
}
