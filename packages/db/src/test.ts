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
import { sql, TransactionRollbackError } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { join } from 'node:path'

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

/**
 * A catalogue big enough for a query plan to matter.
 *
 * One statement rather than one per row: the point of seeding this many is to measure the plan, and inserting
 * twenty thousand rows one at a time would cost more than the query being measured. Roughly one row in a hundred
 * carries the word the tests search for, which is the shape of a real catalogue — a few matches among many.
 */
export async function seedManyApps(db: TestDatabase, count: number, word = 'Delta'): Promise<void> {
  await db.execute(sql`
    insert into catalog (bundle_id, canonical_source_id, source_ids, source_count, name, min_trust_rank)
    select 'com.seed.' || n, 'seed.example', array['seed.example'], 1,
           case when n % 97 = 0 then ${word} || ' Emulator ' || n else 'Filler App ' || n end, 2
    from generate_series(1, ${count}) as n
  `)
  // Without statistics the planner has no reason to prefer the index, and the plan a test reads would be the
  // plan an empty table produces rather than the one production runs.
  await db.execute(sql`analyze catalog`)
}

/** The plan Postgres chose for the search's text match, as text a test can assert on. */
export async function explainSearch(db: TestDatabase, query: string): Promise<string> {
  const rows = await db.execute(sql`
    explain select bundle_id from catalog
    where search @@ websearch_to_tsquery('simple', ${query})
  `)

  return JSON.stringify(rows)
}
