import { describe, expect, it } from 'vitest'
import { appsTable } from '../../src/schema/apps.ts'
import { fetchLogTable } from '../../src/schema/fetch-log.ts'
import { newsTable } from '../../src/schema/news.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { versionsTable } from '../../src/schema/versions.ts'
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

  // The id comes from the address and the slug is permanent, so a publisher who moves the feed gets a new id under the old
  // slug. What the last fetch found is all there is to show until the new address has answered.
  it('keeps a source under its slug, with what it holds, when its address changes', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await syncRegistry(db, [entry('alpha'), entry('beta')])
      const sourceId = 'alpha.example'
      const seen = new Date('2026-12-01T00:00:00Z')
      await db.update(sourcesTable).set({
        name: 'Alpha Apps',
        contentHash: 'hash-one',
        etag: 'W/"one"',
        lastModified: 'Tue, 01 Dec 2026 00:00:00 GMT',
        lastChangedAt: seen
      })
      await db.insert(appsTable).values({ sourceId, bundleId: 'com.a', name: 'A' })
      await db.insert(versionsTable).values({ sourceId, bundleId: 'com.a', version: '1.0' })
      await db.insert(newsTable).values({ sourceId, identifier: 'hello' })
      await db.insert(fetchLogTable).values({ sourceId, at: seen, status: 'ok' })

      await syncRegistry(db, [entry('alpha', { id: 'moved.example', url: 'https://moved.example' }), entry('beta')])

      const rows = await db.select().from(sourcesTable).orderBy(sourcesTable.slug)
      expect(rows.map((row) => [row.slug, row.id, row.url])).toEqual([
        ['alpha', 'moved.example', 'https://moved.example'],
        ['beta', 'beta.example', 'https://beta.example']
      ])
      expect(rows[0]).toMatchObject({ name: 'Alpha Apps', contentHash: 'hash-one', lastChangedAt: seen })
      expect(rows[0], 'the old server’s validators mean nothing to the new one').toMatchObject({
        etag: null,
        lastModified: null
      })
      for (const table of [appsTable, versionsTable, newsTable, fetchLogTable]) {
        expect(await db.select({ sourceId: table.sourceId }).from(table)).toEqual([{ sourceId: 'moved.example' }])
      }
    })
  })

  it('takes over an address another entry gives up', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await syncRegistry(db, [entry('alpha'), entry('beta')])
      await syncRegistry(db, [entry('alpha', { id: 'beta.example', url: 'https://beta.example' })])

      const rows = await db.select().from(sourcesTable)
      expect(rows.map((row) => [row.slug, row.id])).toEqual([['alpha', 'beta.example']])
    })
  })

  it('lets two entries change places', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await syncRegistry(db, [entry('alpha'), entry('beta')])
      await syncRegistry(db, [entry('alpha', { id: 'beta.example' }), entry('beta', { id: 'alpha.example' })])

      const rows = await db.select().from(sourcesTable).orderBy(sourcesTable.slug)
      expect(rows.map((row) => [row.slug, row.id])).toEqual([
        ['alpha', 'beta.example'],
        ['beta', 'alpha.example']
      ])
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
