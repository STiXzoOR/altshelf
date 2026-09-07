import { DatabaseSync } from 'node:sqlite'
import { SCHEMA_SQL } from './snapshot/create.ts'
import { fromHandle, type Snapshot } from './snapshot/open.ts'

/**
 * A snapshot for a test: in memory, created from the same SQL a real one is (ADR 0044).
 *
 * PGlite is gone with Postgres. An in-memory SQLite database is created in about a millisecond, so every test gets
 * its own rather than sharing one and rolling back — which is simpler than the transaction dance it replaces, and
 * removes the shared state that made one test's leftovers another's mystery.
 */
export type TestDatabase = Snapshot

function fresh(): TestDatabase {
  const file = new DatabaseSync(':memory:')
  file.exec('pragma foreign_keys = on')
  for (const statement of SCHEMA_SQL) {
    file.exec(statement)
  }

  return fromHandle(file)
}

export async function withTestDb<T>(run: (db: TestDatabase) => Promise<T>): Promise<T> {
  return run(fresh())
}

/** The same thing, kept for the tests that named it when a shared database made the two different. */
export async function withFreshDb<T>(run: (db: TestDatabase) => Promise<T>): Promise<T> {
  return run(fresh())
}
