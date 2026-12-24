import { type SQL, sql } from 'drizzle-orm'
import { catalogTable } from '../schema/catalog.ts'

const DAY = 86_400_000

/**
 * Whether an app's newest version is dated no more than a day after the last index run, or not dated at all.
 *
 * A date further ahead is a mistake in the feed, and would lead what is new until it came. The day is for feeds that give
 * a date and no time, from a time zone ahead of the run's. Before the first run no date is too far ahead.
 */
export const isDatedByNow = (now: Date | null | undefined): SQL | undefined =>
  now === null || now === undefined
    ? undefined
    : sql`(${catalogTable.latestDate} is null or ${catalogTable.latestDate} <= ${now.getTime() + DAY})`
