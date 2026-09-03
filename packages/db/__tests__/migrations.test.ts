import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { withFreshDb, withTestDb } from '../src/test.ts'

const names = (rows: readonly Record<string, unknown>[], column: string): string[] =>
  rows.map((row) => String(row[column])).toSorted()

describe('migrations', () => {
  // Tests run against the real generated SQL, never a hand-written test schema. A second schema definition is a
  // second thing to keep in step, and the one that drifts is always the one nobody runs in production.
  // Drizzle keeps its own bookkeeping table in a `drizzle` schema, so `public` holds exactly the seven of spec §6.
  it('applies to an empty database and creates every table', async () => {
    await withFreshDb(async (db) => {
      const result = await db.execute(sql`select tablename from pg_tables where schemaname = 'public'`)
      expect(names(result.rows, 'tablename')).toEqual([
        'apps',
        'catalog',
        'fetch_log',
        'image_health',
        'news',
        'sources',
        'versions'
      ])
    })
  })

  it('creates the trigram extension the typo-tolerant search depends on', async () => {
    await withFreshDb(async (db) => {
      const result = await db.execute(sql`select extname from pg_extension where extname = 'pg_trgm'`)
      expect(result.rows).toHaveLength(1)
    })
  })

  it('creates the GIN indexes search reads through', async () => {
    await withFreshDb(async (db) => {
      const result = await db.execute(sql`select indexname from pg_indexes where schemaname = 'public'`)
      const indexes = names(result.rows, 'indexname')
      expect(indexes).toContain('catalog_search_idx')
      expect(indexes).toContain('apps_search_idx')
      expect(indexes).toContain('catalog_name_trgm_idx')
      expect(indexes).toContain('sources_next_fetch_at_idx')
    })
  })

  it('generates the search column rather than leaving it to a trigger', async () => {
    await withTestDb(async (db) => {
      await db.execute(
        sql`insert into sources (id, slug, url, trust) values ('a.example', 'a', 'https://a.example', 'unverified')`
      )
      await db.execute(
        sql`insert into apps (source_id, bundle_id, name, developer) values ('a.example', 'com.a.b', 'Delta', 'Ada')`
      )
      const result = await db.execute(sql`select search::text as search from apps where bundle_id = 'com.a.b'`)
      expect(String(result.rows[0]?.search)).toContain('delta')
    })
  })

  // Isolation is a rolled-back transaction rather than a fresh database, which is the same guarantee for a fraction
  // of the cost: no test can observe another's writes.
  it('discards what a test wrote, so no test can observe another', async () => {
    await withTestDb(async (db) => {
      await db.execute(
        sql`insert into sources (id, slug, url, trust) values ('b.example', 'b', 'https://b.example', 'unverified')`
      )
    })
    await withTestDb(async (db) => {
      const result = await db.execute(sql`select count(*)::int as count from sources`)
      expect(result.rows[0]?.count).toBe(0)
    })
  })
})
