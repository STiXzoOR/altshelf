/**
 * A real Postgres, in memory, with the real migrations.
 *
 * PGlite is Postgres compiled to WebAssembly, so `to_tsvector`, generated columns, GIN indexes and `pg_trgm` all
 * behave as they will in production. `pg_trgm` is a contrib module rather than something PGlite bundles, so it is
 * registered here before the migration that creates it runs. Testing against a hand-written test schema would mean two definitions of the
 * database, and the one that drifts is always the one nobody runs live.
 *
 * A fresh database per call, not one shared and truncated between tests: a suite that leaks state produces tests
 * that pass alone and fail in company, which is the worst kind to debug.
 */
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { join } from 'node:path'

export const MIGRATIONS_DIR = join(import.meta.dirname, '../migrations')

export type TestDatabase = ReturnType<typeof drizzle>

export async function withTestDb<T>(run: (db: TestDatabase) => Promise<T>): Promise<T> {
  const client = new PGlite({ extensions: { pg_trgm } })
  const db = drizzle(client)

  try {
    await migrate(db, { migrationsFolder: MIGRATIONS_DIR })
    return await run(db)
  } finally {
    await client.close()
  }
}
