import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import type { ParseResult } from '@altshelf/core/parse'
import { appsTable } from '../../src/schema/apps.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { versionsTable } from '../../src/schema/versions.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'
import { type SourceFacts, upsertSource } from '../../src/write/upsert-source.ts'

const facts: SourceFacts = {
  id: 'a.example',
  slug: 'alpha',
  url: 'https://a.example',
  trust: 'unverified',
  flags: [],
  origins: ['seed'],
  blocked: false,
  contentHash: 'hash-one',
  etag: null,
  lastModified: null,
  bytes: 100,
  durationMs: 5,
  fetchedAt: new Date('2026-09-03T00:00:00Z')
}

const app = (bundleId: string, name: string, version = '1.0'): ParseResult['apps'][number] => ({
  bundleIdentifier: bundleId,
  name,
  category: 'utilities',
  screenshots: [],
  versions: [{ version, date: '2026-09-01T00:00:00Z', downloadURL: `https://a.example/${bundleId}.ipa`, size: 10 }]
})

const parsed = (apps: ParseResult['apps']): ParseResult => ({
  source: { id: 'a.example', name: 'Alpha' },
  apps,
  news: [],
  warnings: []
})

describe('upsertSource', () => {
  it('writes the source, its apps and their versions', async () => {
    await withTestDb(async (db: TestDatabase) => {
      const result = await upsertSource(db, facts, parsed([app('com.a.one', 'One')]))

      expect(result.changed).toBe(true)
      expect(result.appCount).toBe(1)
      expect(await db.select().from(appsTable)).toHaveLength(1)
      expect(await db.select().from(versionsTable)).toHaveLength(1)
    })
  })

  // The rule the AGENTS file names: an unchanged content hash skips the write. It is a tested behaviour rather than
  // an optimisation, because `last_changed_at` is what the storefront shows and a needless write moves it.
  it('writes nothing on a second run with an unchanged content hash', async () => {
    await withTestDb(async (db: TestDatabase) => {
      const first = await upsertSource(db, facts, parsed([app('com.a.one', 'One')]))
      const second = await upsertSource(db, facts, parsed([app('com.a.one', 'Renamed')]))

      expect(first.changed).toBe(true)
      expect(second.changed).toBe(false)

      const rows = await db.select().from(appsTable)
      expect(rows[0]?.name, 'the body did not change, so nothing was rewritten').toBe('One')
    })
  })

  it('rewrites when the content hash moves', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await upsertSource(db, facts, parsed([app('com.a.one', 'One')]))
      const second = await upsertSource(db, { ...facts, contentHash: 'hash-two' }, parsed([app('com.a.one', 'Two')]))

      expect(second.changed).toBe(true)
      expect((await db.select().from(appsTable))[0]?.name).toBe('Two')
    })
  })

  // The one that gets forgotten. An upsert that only inserts and updates leaves an app on the site after the source
  // has stopped carrying it.
  it('removes an app the feed no longer carries', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await upsertSource(db, facts, parsed([app('com.a.one', 'One'), app('com.a.two', 'Two')]))
      await upsertSource(db, { ...facts, contentHash: 'hash-two' }, parsed([app('com.a.one', 'One')]))

      const rows = await db.select().from(appsTable)
      expect(rows.map((row) => row.bundleId)).toEqual(['com.a.one'])
    })
  })

  it('removes the versions of an app it removed', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await upsertSource(db, facts, parsed([app('com.a.one', 'One'), app('com.a.two', 'Two')]))
      await upsertSource(db, { ...facts, contentHash: 'hash-two' }, parsed([app('com.a.one', 'One')]))

      const rows = await db.select().from(versionsTable)
      expect(rows.every((row) => row.bundleId === 'com.a.one')).toBe(true)
    })
  })

  it('records registry facts on the row even when the body is unchanged', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await upsertSource(db, facts, parsed([app('com.a.one', 'One')]))
      await upsertSource(db, { ...facts, trust: 'developer' }, parsed([app('com.a.one', 'One')]))

      const rows = await db.select().from(sourcesTable).where(eq(sourcesTable.id, 'a.example'))
      expect(rows[0]?.trust, 'a reviewer raising trust must not wait for the feed to change').toBe('developer')
    })
  })

  it('keeps the position of each version, so the storefront knows which is latest', async () => {
    await withTestDb(async (db: TestDatabase) => {
      const twoVersions = {
        ...app('com.a.one', 'One'),
        versions: [
          { version: '2.0', date: '2026-09-02T00:00:00Z', downloadURL: 'https://a.example/2.ipa', size: 10 },
          { version: '1.0', date: '2026-09-01T00:00:00Z', downloadURL: 'https://a.example/1.ipa', size: 10 }
        ]
      } as ParseResult['apps'][number]

      await upsertSource(db, facts, parsed([twoVersions]))

      const rows = await db.select().from(versionsTable)
      expect(rows.find((row) => row.version === '2.0')?.position).toBe(0)
      expect(rows.find((row) => row.version === '1.0')?.position).toBe(1)
    })
  })
})
