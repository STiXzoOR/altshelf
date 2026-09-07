import type { Snapshot } from './snapshot/open.ts'

/**
 * What every repository and write takes (ADR 0044): a snapshot, opened. It was a `PgDatabase` until 2026-09-07, and
 * the seam is unchanged — a caller still hands one database to a function that reads or writes it.
 */
export type Db = Snapshot
