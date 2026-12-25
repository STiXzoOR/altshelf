import { drizzle } from 'drizzle-orm/sqlite-proxy'
import { DatabaseSync } from 'node:sqlite'
import { fold } from './fold.ts'

/**
 * A snapshot, opened (ADR 0044).
 *
 * `node:sqlite` rather than a driver from npm: it is Node 24's standard library, so nothing native is compiled and
 * nothing native ships to a serverless function. Drizzle reaches it through `sqlite-proxy`, which asks for rows as
 * arrays of values and leaves the connection to us — the same query builder the Postgres schema used, over a file.
 *
 * One consequence to know: a raw `db.all(sql`…`)` hands back each row as an array of values in the query's column
 * order, because that is what `sqlite-proxy` asks the driver for and Drizzle has no column names to map by. A typed
 * `db.select()` is unaffected — Drizzle knows the columns there. Prefer `select()`; read positionally when raw SQL is
 * genuinely the clearer thing.
 *
 * The handle is memory-mapped and, for a reader, read-only: a page renders from the catalogue and must not be able
 * to change it. Opening is free — the measurements in ADR 0044 put it under a millisecond — so a module can hold
 * one for the life of a process.
 */
export interface OpenOptions {
  readOnly?: boolean
}

/** 256 MB, comfortably more than the whole catalogue, so every page a query touches is mapped rather than read. */
const MMAP_BYTES = 268_435_456

export type Snapshot = ReturnType<typeof drizzle>

export function openSnapshot(path: string, options: OpenOptions = {}): Snapshot {
  const file = new DatabaseSync(path, { readOnly: options.readOnly === true })
  file.exec(`pragma mmap_size = ${MMAP_BYTES}`)
  if (options.readOnly !== true) {
    file.exec('pragma foreign_keys = on')
    file.exec('pragma journal_mode = wal')
  }

  return fromHandle(file)
}

/** The same database over a handle the caller owns — an in-memory one in a test, a writable one in the indexer. */
export function fromHandle(file: DatabaseSync): Snapshot {
  file.function('fold', { deterministic: true }, (text) => (typeof text === 'string' ? fold(text) : null))

  return drizzle(async (query, params, method) => {
    const statement = file.prepare(query)
    // `node:sqlite` refuses `undefined` outright — "cannot be bound to SQLite parameter" — where a column the
    // caller left out means SQL NULL. Drizzle sends one for every optional column, so the two are reconciled here.
    const bound = params.map((value: unknown) => (value === undefined ? null : value)) as never[]
    if (method === 'run') {
      statement.run(...bound)
      return { rows: [] }
    }
    // `sqlite-proxy` wants each row as an array of values in the query's own column order, and `setReturnArrays`
    // is how `node:sqlite` gives one. Reading the row as an object instead would lose columns: a join selects
    // `apps.name` and `sources.name` together, and an object keyed by column name keeps only the last of them.
    statement.setReturnArrays(true)
    const rows = statement.all(...bound) as unknown as unknown[][]

    return { rows: method === 'get' ? (rows[0] ?? []) : rows }
  })
}
