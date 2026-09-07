import { sql } from 'drizzle-orm'
import { mkdtempSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { catalogTable } from '../../src/schema/catalog.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { createSnapshot } from '../../src/snapshot/create.ts'
import { openSnapshot } from '../../src/snapshot/open.ts'
import { rebuildSearchIndex, vacuumInto } from '../../src/snapshot/publish.ts'
import { withTestDb } from '../../src/test.ts'

/**
 * The snapshot is the catalogue (ADR 0044): a SQLite file the indexer writes and the deployment carries. What a
 * Postgres column did by type, SQLite does by convention — an array and a document are JSON text, an instant is
 * milliseconds — so the conventions are what these assert.
 */
const tempFile = (name: string) => join(mkdtempSync(join(tmpdir(), 'altshelf-snapshot-')), name)

describe('a snapshot', () => {
  it('is created with every table the catalogue needs', async () => {
    const path = tempFile('created.db')
    createSnapshot(path)
    const db = openSnapshot(path, { readOnly: true })

    // A raw read hands back rows as value arrays, not objects: `sqlite-proxy` asks the driver for positions.
    const tables = await db.all<[string]>(sql`select name from sqlite_master where type = 'table' order by name`)

    expect(tables.map(([name]) => name)).toEqual(
      expect.arrayContaining(['apps', 'catalog', 'fetch_log', 'image_health', 'news', 'sources', 'versions'])
    )
  })

  it('refuses a write through a read-only handle, so a page cannot change the catalogue it renders', async () => {
    const path = tempFile('readonly.db')
    createSnapshot(path)
    const db = openSnapshot(path, { readOnly: true })

    await expect(
      db.insert(sourcesTable).values({ id: 'a.example', slug: 'a', url: 'https://a.example', trust: 'community' })
    ).rejects.toThrow()
  })
})

describe('the column conventions', () => {
  it('round-trips an array as JSON text, so a store scope can read it with json_each', async () => {
    await withTestDb(async (db) => {
      await db.insert(sourcesTable).values({
        id: 'a.example',
        slug: 'a',
        url: 'https://a.example',
        trust: 'community',
        flags: ['nsfw', 'tweaked'],
        origins: ['registry']
      })

      const [row] = await db.select().from(sourcesTable)
      expect(row?.flags).toEqual(['nsfw', 'tweaked'])
      expect(row?.origins).toEqual(['registry'])

      const [named] = await db
        .select({ id: sourcesTable.id })
        .from(sourcesTable)
        .where(sql`exists (select 1 from json_each(${sourcesTable.flags}) where value = 'tweaked')`)
      expect(named?.id).toBe('a.example')
    })
  })

  it('round-trips a document as JSON text', async () => {
    await withTestDb(async (db) => {
      await db.insert(sourcesTable).values({ id: 'a.example', slug: 'a', url: 'https://a.example', trust: 'community' })
      await db.insert(catalogTable).values({
        bundleId: 'com.a',
        canonicalSourceId: 'a.example',
        name: 'A',
        screenshots: [{ url: 'https://a.example/1.png', width: 10, height: 20 }]
      })

      const [row] = await db.select().from(catalogTable)
      expect(row?.screenshots).toEqual([{ url: 'https://a.example/1.png', width: 10, height: 20 }])
    })
  })

  it('round-trips an instant and orders by it, newest first', async () => {
    await withTestDb(async (db) => {
      await db.insert(sourcesTable).values({ id: 'a.example', slug: 'a', url: 'https://a.example', trust: 'community' })
      const older = new Date('2026-01-02T03:04:05.678Z')
      const newer = new Date('2026-09-07T00:00:00.000Z')
      await db.insert(catalogTable).values([
        { bundleId: 'com.older', canonicalSourceId: 'a.example', name: 'Older', latestDate: older },
        { bundleId: 'com.newer', canonicalSourceId: 'a.example', name: 'Newer', latestDate: newer }
      ])

      const rows = await db
        .select()
        .from(catalogTable)
        .orderBy(sql`${catalogTable.latestDate} desc`)

      expect(rows.map((row) => row.bundleId)).toEqual(['com.newer', 'com.older'])
      expect(rows[1]?.latestDate).toBeInstanceOf(Date)
      expect(rows[1]?.latestDate?.toISOString()).toBe(older.toISOString())
    })
  })

  it('round-trips a boolean', async () => {
    await withTestDb(async (db) => {
      await db
        .insert(sourcesTable)
        .values({ id: 'a.example', slug: 'a', url: 'https://a.example', trust: 'community', blocked: true })

      const [row] = await db.select().from(sourcesTable)
      expect(row?.blocked).toBe(true)
    })
  })
})

describe('the search index', () => {
  it('answers a match once it is rebuilt, which is what replaces the generated tsvector', async () => {
    await withTestDb(async (db) => {
      await db.insert(sourcesTable).values({ id: 'a.example', slug: 'a', url: 'https://a.example', trust: 'community' })
      await db.insert(catalogTable).values([
        { bundleId: 'com.rileytestut.Delta', canonicalSourceId: 'a.example', name: 'Delta', subtitle: 'Classic games' },
        { bundleId: 'com.other', canonicalSourceId: 'a.example', name: 'Something else' }
      ])
      await rebuildSearchIndex(db)

      const hits = await db.all<[string]>(
        sql`select c.bundle_id from catalog_fts f join catalog c on c.rowid = f.rowid where catalog_fts match 'delta'`
      )

      expect(hits.map(([bundleId]) => bundleId)).toEqual(['com.rileytestut.Delta'])
    })
  })
})

describe('publishing', () => {
  it('copies a live snapshot into a file that opens and answers', async () => {
    const path = tempFile('published.db')
    await withTestDb(async (db) => {
      await db.insert(sourcesTable).values({ id: 'a.example', slug: 'a', url: 'https://a.example', trust: 'community' })
      await rebuildSearchIndex(db)
      await vacuumInto(db, path)
    })

    expect(statSync(path).size).toBeGreaterThan(0)
    const published = openSnapshot(path, { readOnly: true })
    const [row] = await published.select().from(sourcesTable)
    expect(row?.slug).toBe('a')
  })
})
