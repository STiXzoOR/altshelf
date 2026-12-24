import { inArray, type SQL, sql } from 'drizzle-orm'
import { appsTable } from '../schema/apps.ts'
import { fetchLogTable } from '../schema/fetch-log.ts'
import { newsTable } from '../schema/news.ts'
import { sourcesTable } from '../schema/sources.ts'
import { REACHED } from './reached.ts'

const lastAnswer = sql`(select max(${fetchLogTable.at}) from ${fetchLogTable} where ${fetchLogTable.sourceId} = ${sourcesTable.id} and ${inArray(fetchLogTable.status, REACHED)})`

/** When it was last read. The newest attempt of a source that no longer answers read nothing. */
const readAt = sql`case when ${sourcesTable.status} = 'ok' then ${sourcesTable.lastFetchedAt} else coalesce(${lastAnswer}, ${sourcesTable.lastFetchedAt}) end`

/** The newest date that is not later than the reading. A feed may date a story in 2050, which hides no other. */
const newestVersion = sql`(select max(${appsTable.latestDate}) from ${appsTable} where ${appsTable.sourceId} = ${sourcesTable.id} and ${appsTable.latestDate} <= ${readAt})`
const newestStory = sql`(select max(${newsTable.date}) from ${newsTable} where ${newsTable.sourceId} = ${sourcesTable.id} and ${newsTable.date} <= ${readAt})`

const newest = sql`nullif(max(coalesce(${sourcesTable.lastChangedAt}, 0), coalesce(${newestVersion}, 0), coalesce(${newestStory}, 0)), 0)`

/**
 * The newest day a source shows a sign of life: its feed changed, or a version or a story in it has that date.
 *
 * `last_changed_at` alone is not enough. A feed read again after an upgrade cleared its hash keeps its old day there.
 */
export const changedAt: SQL<Date | null> = sql<Date | null>`(${newest})`.mapWith(sourcesTable.lastChangedAt)
