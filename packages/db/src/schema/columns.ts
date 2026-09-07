import { integer, text } from 'drizzle-orm/sqlite-core'

/**
 * What a Postgres column did by type, SQLite does by convention (ADR 0044).
 *
 * An array and a document are JSON text: SQLite reads them with `json_each` and `json_extract`, which is what the
 * store scope and the flag filters use, and Drizzle hands them back parsed. An instant is milliseconds since the
 * epoch, so it sorts numerically and arrives as a `Date`, which is what every consumer already expects.
 */
export const jsonArray = <T extends string>(name: string) => text(name, { mode: 'json' }).$type<T[]>()

export const jsonDoc = <T>(name: string) => text(name, { mode: 'json' }).$type<T>()

export const instant = (name: string) => integer(name, { mode: 'timestamp_ms' })

/** The FTS5 table beside `catalog`, declared in SQL because Drizzle has no virtual-table builder. */
export const CATALOG_FTS = 'catalog_fts'
