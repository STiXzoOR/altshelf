/**
 * The handle every read and write takes.
 *
 * Three drivers are in play — Neon's HTTP one for request-time reads, its pooled one for the indexer, and PGlite in
 * tests — and their concrete types differ. `PgDatabase` is the base all three extend, so the repository is written
 * once and a test can hand it the same thing production does. `Record<string, unknown>` for the schema generic
 * rather than the default `Record<string, never>`, which no real driver satisfies.
 */
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'

export type Db = PgDatabase<PgQueryResultHKT, Record<string, unknown>>
