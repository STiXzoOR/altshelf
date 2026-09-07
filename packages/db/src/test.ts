import { sql } from 'drizzle-orm'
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

/**
 * A catalogue big enough to tell an index from a scan.
 *
 * One row in every ninety-seven carries the word, so a search over the seeded rows has something to find and the
 * rest is the noise it has to get past.
 */
export async function seedManyApps(db: TestDatabase, count: number, word = 'Delta'): Promise<void> {
  await db.run(sql`
    with recursive counter(n) as (select 1 union all select n + 1 from counter where n < ${count})
    insert into catalog (bundle_id, canonical_source_id, source_ids, source_count, name, kinds, flags, min_trust_rank)
    select 'com.seed.' || n, 'seed.example', '["seed.example"]', 1,
           case when n % 97 = 0 then ${word} || ' Emulator ' || n else 'Filler App ' || n end,
           '[]', '[]', 2
    from counter
  `)
}

/** What SQLite says it will do to answer the search, so a test can tell the index from a scan. */
export async function explainSearch(db: TestDatabase, query: string): Promise<string> {
  const rows = await db.all<[number, number, number, string]>(
    sql`explain query plan select bundle_id from catalog
        where catalog.rowid in (select rowid from catalog_fts where catalog_fts match ${query})`
  )

  return rows.map((row) => row[3]).join(' | ')
}
