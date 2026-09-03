/**
 * A real Postgres, in memory, with the real migrations.
 *
 * PGlite is Postgres compiled to WebAssembly, so `to_tsvector`, generated columns, GIN indexes and `pg_trgm` all
 * behave as they will in production. Testing against a hand-written test schema would mean two definitions of the
 * database, and the one that drifts is always the one nobody runs live. `pg_trgm` is a contrib module rather than
 * something PGlite bundles, so it is registered before the migration that creates it runs.
 *
 * Isolation is a transaction that is always rolled back, not a fresh database per test. Booting PGlite and applying
 * the migrations costs about six seconds, which timed out three tests before this was measured; a rollback gives
 * the same guarantee — no test can observe another's writes — for the price of a `BEGIN`. `withFreshDb` still
 * exists for the handful of tests that are about the migrations themselves.
 */
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { TransactionRollbackError } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { join } from 'node:path'
import type { Db } from './database.ts'

export const MIGRATIONS_DIR = join(import.meta.dirname, '../migrations')

/**
 * The concrete PGlite handle, not the `Db` seam.
 *
 * Tests need `execute` to come back typed, and the base `PgDatabase` deliberately leaves its result shape to the
 * driver. Anything typed here is still assignable to `Db`, so a test can hand it straight to the repository.
 */
export type TestDatabase = ReturnType<typeof drizzle>

async function migrated(): Promise<ReturnType<typeof drizzle>> {
  const client = new PGlite({ extensions: { pg_trgm } })
  const db = drizzle(client)
  await migrate(db, { migrationsFolder: MIGRATIONS_DIR })
  return db
}

/** A brand new database, migrated. Slow, and only worth it for tests about the migrations. */
export async function withFreshDb<T>(run: (db: TestDatabase) => Promise<T>): Promise<T> {
  return run(await migrated())
}

/** One migrated database per worker, created on first use. */
let shared: Promise<ReturnType<typeof drizzle>> | undefined

export async function withTestDb<T>(run: (db: TestDatabase) => Promise<T>): Promise<T> {
  shared ??= migrated()
  const db = await shared

  let result: T | undefined
  try {
    await db.transaction(async (tx) => {
      result = await run(tx as unknown as TestDatabase)
      // Throws, which is how Drizzle signals a rollback. Everything the test wrote is discarded here.
      tx.rollback()
    })
  } catch (error) {
    if (!(error instanceof TransactionRollbackError)) {
      throw error
    }
  }

  return result as T
}
