import { eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { parseFeed, type ParseResult } from '@altshelf/core/parse'
import { sources } from '../../src/repository/sources.ts'
import { archiveUrl } from '../../src/repository/versions.ts'
import { appsTable } from '../../src/schema/apps.ts'
import { newsTable } from '../../src/schema/news.ts'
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

  it('derives what a version installs from the version itself, because a feed almost never says (2026-09-07)', async () => {
    // `kinds` is what the reader's store filters on (ADR 0043). It was read from a `kind` field the AltShelf format
    // defines and third-party feeds do not send, so every app in production carried none and choosing a store
    // emptied the site. `appKinds` derives it from the download address, which is what it was written for.
    await withTestDb(async (db: TestDatabase) => {
      const pal = {
        ...app('com.a.pal', 'Pal'),
        versions: [
          {
            version: '1.0',
            date: '2026-09-01T00:00:00Z',
            downloadURL: 'https://a.example/pal/',
            assetURLs: { app: 'https://a.example/x' },
            size: 10
          }
        ]
      } as ParseResult['apps'][number]

      await upsertSource(db, facts, parsed([app('com.a.ipa', 'Ipa'), pal]))
      const rows = await db.select().from(appsTable).orderBy(appsTable.bundleId)

      expect(rows.find((row) => row.bundleId === 'com.a.ipa')?.kinds).toEqual(['ipa'])
      expect(rows.find((row) => row.bundleId === 'com.a.pal')?.kinds).toEqual(['pal'])
    })
  })

  it('writes the kind that only its app gives a version', async () => {
    await withTestDb(async (db: TestDatabase) => {
      const entry = (bundleIdentifier: string, downloadURL: string) => ({
        bundleIdentifier,
        name: bundleIdentifier,
        marketplaceID: '6448391144',
        versions: [{ version: '1.0', date: '2026-09-01', downloadURL, size: 10 }]
      })
      const feed = {
        name: 'Alpha',
        apps: [
          entry('com.a.folder', 'https://a.example/adps/a/2_0_2'),
          entry('com.a.manifest', 'https://a.example/adps/a/2_0_b/manifest.json')
        ]
      }

      await upsertSource(db, facts, parseFeed(JSON.stringify(feed), { url: 'https://a.example' }))
      const apps = await db.select().from(appsTable)
      const rows = await db.select().from(versionsTable).orderBy(versionsTable.bundleId)

      expect(apps.map((row) => row.kinds)).toEqual([['pal'], ['pal']])
      expect(rows.map((row) => row.kind)).toEqual(['pal', null])
      expect(rows.map(archiveUrl)).toEqual([null, null])
    })
  })

  it('writes the marketplace identifier, which tells that a source holds a PAL app', async () => {
    await withTestDb(async (db: TestDatabase) => {
      const versions = [{ version: '1.0', date: '2026-09-01', downloadURL: 'https://a.example/adp', size: 10 }]
      const feed = {
        name: 'Alpha',
        apps: [{ bundleIdentifier: 'com.a.pal', name: 'Pal', marketplaceID: '6448391144', versions }]
      }

      await upsertSource(db, facts, parseFeed(JSON.stringify(feed), { url: 'https://a.example' }))
      const [row] = await db.select().from(appsTable)

      expect(row).toMatchObject({ marketplaceId: '6448391144', kinds: ['pal'] })
      expect((await sources.bySlug(db, 'alpha'))?.hasPalApp).toBe(true)
    })
  })

  it('offers the file that a link names in its query', async () => {
    await withTestDb(async (db: TestDatabase) => {
      const downloadURL = 'https://proxy.example/apps?=owner/repo/releases/download/1.0/Name_%40owner.ipa'
      const proxied = app('com.a.proxied', 'Proxied')

      await upsertSource(
        db,
        facts,
        parsed([{ ...proxied, versions: proxied.versions.map((version) => ({ ...version, downloadURL })) }])
      )
      const [row] = await db.select().from(versionsTable)

      expect((await db.select().from(appsTable))[0]?.kinds).toEqual(['ipa'])
      expect(archiveUrl(row!)).toBe(downloadURL)
    })
  })

  it('says nothing about a version whose address tells nothing, rather than guessing', async () => {
    await withTestDb(async (db: TestDatabase) => {
      const opaque = {
        ...app('com.a.opaque', 'Opaque'),
        versions: [
          { version: '1.0', date: '2026-09-01T00:00:00Z', downloadURL: 'https://a.example/download?id=7', size: 10 }
        ]
      } as ParseResult['apps'][number]

      await upsertSource(db, facts, parsed([opaque]))
      const [row] = await db.select().from(appsTable)

      expect(row?.kinds).toEqual([])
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

// Feeds are not well-formed data. Milestone 2's corpus counted 545 duplicate bundle ids inside a single source,
// and production turned up a feed carrying two news items sharing one identifier. Both collide with a composite
// primary key, so the feed has to be de-duplicated before it reaches the database — first occurrence wins, which
// is what the clients themselves do.
describe('upsertSource with a feed that repeats itself', () => {
  it('keeps the first of two apps sharing a bundle id', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await upsertSource(db, facts, parsed([app('com.a.one', 'First'), app('com.a.one', 'Second')]))

      const rows = await db.select().from(appsTable)
      expect(rows).toHaveLength(1)
      expect(rows[0]?.name).toBe('First')
    })
  })

  it('keeps the first of two versions sharing a version and build', async () => {
    await withTestDb(async (db: TestDatabase) => {
      const repeated = {
        ...app('com.a.one', 'One'),
        versions: [
          { version: '1.0', date: '2026-09-02T00:00:00Z', downloadURL: 'https://a.example/a.ipa', size: 1 },
          { version: '1.0', date: '2026-09-01T00:00:00Z', downloadURL: 'https://a.example/b.ipa', size: 2 }
        ]
      } as ParseResult['apps'][number]

      await upsertSource(db, facts, parsed([repeated]))

      const rows = await db.select().from(versionsTable)
      expect(rows).toHaveLength(1)
      expect(rows[0]?.size).toBe(1)
    })
  })

  it('keeps the first of two news items sharing an identifier', async () => {
    await withTestDb(async (db: TestDatabase) => {
      const news = [
        { identifier: 'new-update', title: 'First', date: '2026-09-02T00:00:00Z' },
        { identifier: 'new-update', title: 'Second', date: '2026-09-02T00:00:00Z' }
      ]
      await upsertSource(db, facts, { ...parsed([app('com.a.one', 'One')]), news })

      const rows = await db.select().from(newsTable)
      expect(rows).toHaveLength(1)
      expect(rows[0]?.title).toBe('First')
    })
  })
})

describe('upsertSource and what the feed says of itself', () => {
  it('writes the feed’s own nsfw beside the reviewed flags, and takes it back when the feed does', async () => {
    await withTestDb(async (db: TestDatabase) => {
      const declared = parsed([app('com.a.one', 'One')])
      await upsertSource(db, facts, { ...declared, source: { ...declared.source, nsfw: true } })
      expect((await db.select().from(sourcesTable))[0]).toMatchObject({ feedNsfw: true, flags: [] })

      await upsertSource(db, { ...facts, contentHash: 'hash-two' }, declared)
      expect((await db.select().from(sourcesTable))[0]?.feedNsfw).toBe(false)
    })
  })

  it('writes an app’s Patreon terms beside the campaign’s link, and keeps empty ones', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await upsertSource(
        db,
        facts,
        parsed([
          { ...app('com.a.both', 'Both'), patreonURL: 'https://patreon.com/a', patreon: { pledge: 3, benefit: '1' } },
          { ...app('com.b.any', 'Any'), patreon: {} },
          { ...app('com.c.linked', 'Linked'), patreonURL: 'https://patreon.com/c', patreon: {} },
          { ...app('com.d.link', 'Link'), patreonURL: 'https://patreon.com/d' },
          app('com.e.free', 'Free')
        ])
      )

      const rows = await db.select().from(appsTable).orderBy(appsTable.bundleId)
      expect(rows.map((row) => row.patreon)).toEqual([
        { url: 'https://patreon.com/a', terms: { pledge: 3, benefit: '1' } },
        { terms: {} },
        { url: 'https://patreon.com/c', terms: {} },
        { url: 'https://patreon.com/d' },
        null
      ])
    })
  })

  // `last_changed_at` is what the storefront shows as "updated". Reading every feed again because this project
  // gained a column is not an update to any of them.
  it('rewrites a source whose hash was forgotten without moving the date it last changed', async () => {
    await withTestDb(async (db: TestDatabase) => {
      await upsertSource(db, facts, parsed([app('com.a.one', 'One')]))
      await db.update(sourcesTable).set({ contentHash: null })

      const later = { ...facts, fetchedAt: new Date('2026-12-23T00:00:00Z') }
      const result = await upsertSource(db, later, parsed([app('com.a.one', 'Renamed')]))

      expect(result.changed).toBe(true)
      expect((await db.select().from(appsTable))[0]?.name).toBe('Renamed')
      const source = (await db.select().from(sourcesTable))[0]
      expect(source?.lastChangedAt).toEqual(facts.fetchedAt)
      expect(source?.lastFetchedAt).toEqual(later.fetchedAt)
      expect(source?.contentHash).toBe(facts.contentHash)
    })
  })

  // The hash says "this has been written". Saved before the listings, it would say so of a write that stopped halfway,
  // and the next run would find nothing changed and leave them missing.
  it('writes a feed again after a write that stopped halfway', async () => {
    await withTestDb(async (db: TestDatabase) => {
      const first = { ...facts, etag: 'W/"one"', lastModified: 'Thu, 03 Sep 2026 00:00:00 GMT' }
      await upsertSource(db, first, parsed([app('com.a.one', 'One')]))

      const second = { ...first, contentHash: 'hash-two', etag: 'W/"two"' }
      const feed = parsed([app('com.a.one', 'One'), app('com.a.two', 'Two')])
      await db.run(sql`create trigger stop before insert on versions begin select raise(abort, 'stopped'); end`)
      await expect(upsertSource(db, second, feed)).rejects.toThrow()

      const halfway = (await db.select().from(sourcesTable))[0]
      expect(halfway, 'neither feed may be answered "not modified"').toMatchObject({
        contentHash: null,
        etag: null,
        lastModified: null
      })

      await db.run(sql`drop trigger stop`)
      expect((await upsertSource(db, second, feed)).changed).toBe(true)
      expect((await db.select().from(appsTable)).map((row) => row.bundleId)).toEqual(['com.a.one', 'com.a.two'])
      expect((await db.select().from(sourcesTable))[0]).toMatchObject({ contentHash: 'hash-two', etag: 'W/"two"' })
    })
  })
})
