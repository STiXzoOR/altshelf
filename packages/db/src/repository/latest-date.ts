import { type SQL, sql } from 'drizzle-orm'
import { catalogTable } from '../schema/catalog.ts'

const DAY = 86_400_000

const latestOf = (now: Date): number => now.getTime() + DAY

/**
 * Whether an app's newest version is dated no more than a day after the last index run, or not dated at all.
 *
 * A date further ahead is a mistake in the feed, and would lead what is new until it came. The day is for feeds that give
 * a date and no time, from a time zone ahead of the run's. Before the first run no date is too far ahead.
 */
export const isDatedByNow = (now: Date | null | undefined): SQL | undefined =>
  now === null || now === undefined
    ? undefined
    : sql`(${catalogTable.latestDate} is null or ${catalogTable.latestDate} <= ${latestOf(now)})`

/**
 * Newest first, with an undated app last rather than first: SQLite sorts nulls high in a descending order. A list leaves
 * nothing out, so an app whose date is a mistake, as above, stands with the undated ones.
 */
export const newestFirst = (now?: Date | null): SQL =>
  now === null || now === undefined
    ? sql`${catalogTable.latestDate} is null, ${catalogTable.latestDate} desc`
    : sql`(${catalogTable.latestDate} is null or ${catalogTable.latestDate} > ${latestOf(now)}), ${catalogTable.latestDate} desc`

/** The same order for rows that have been read: when each came out, or `null` for one that stands with the undated. */
export const datedByNow = (date: Date | null, now: Date | null): number | null =>
  date === null || (now !== null && date.getTime() > latestOf(now)) ? null : date.getTime()
