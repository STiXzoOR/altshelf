import { describe, expect, it } from 'vitest'
import { appsTable } from '../../src/schema/apps.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'
import { type RegistryFacts, syncRegistry } from '../../src/write/sync-registry.ts'

const entry = (slug: string, over: Partial<RegistryFacts> = {}): RegistryFacts => ({
  id: `${slug}.example`,
  slug,
  url: `https://${slug}.example`,
  trust: 'unverified',
  flags: [],
  origins: ['seed'],
  blocked: false,
  ...over
})

describe('syncRegistry', () => {
  it('creates a row for an entry the database has never seen', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await syncRegistry(db, [entry('alpha')])
      expect((await db.select().from(sourcesTable)).map((row) => row.slug)).toEqual(['alpha'])
    })
  })

  it('leaves a source never fetched, so the next run picks it up', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await syncRegistry(db, [entry('alpha')])
      const rows = await db.select().from(sourcesTable)
      expect(rows[0]?.status).toBe('never')
      expect(rows[0]?.nextFetchAt).toBeNull()
    })
  })

  it('updates a reviewer’s judgement without touching what the last fetch found', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await syncRegistry(db, [entry('alpha')])
      await db.update(sourcesTable).set({ name: 'Fetched name', appCount: 12 })
      await syncRegistry(db, [entry('alpha', { trust: 'developer', flags: ['tweaked'] })])

      const rows = await db.select().from(sourcesTable)
      expect(rows[0]?.trust).toBe('developer')
      expect(rows[0]?.flags).toEqual(['tweaked'])
      expect(rows[0]?.name, 'the feed metadata is the indexer’s, not the registry’s').toBe('Fetched name')
      expect(rows[0]?.appCount).toBe(12)
    })
  })

  // ADR 0001: the registry is the only gate. A row with no entry behind it is a source nothing authorised, so it
  // must stop being served and stop being fetched. Its apps go with it through the cascade.
  it('removes a source whose registry entry is gone', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await syncRegistry(db, [entry('alpha'), entry('beta')])
      await db.insert(appsTable).values({
        sourceId: 'beta.example',
        bundleId: 'com.b',
        name: 'B',
        category: 'utilities'
      })

      await syncRegistry(db, [entry('alpha')])

      expect((await db.select().from(sourcesTable)).map((row) => row.slug)).toEqual(['alpha'])
      expect(await db.select().from(appsTable)).toEqual([])
    })
  })

  it('removes nothing when handed an empty registry, because that is a bug not an instruction', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await syncRegistry(db, [entry('alpha')])
      await syncRegistry(db, [])
      expect(await db.select().from(sourcesTable)).toHaveLength(1)
    })
  })
})
