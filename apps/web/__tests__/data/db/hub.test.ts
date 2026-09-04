import { describe, expect, it, vi } from 'vitest'
import { catalogTable } from '@altshelf/db/schema/catalog'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { canonicalAppOf, categoriesOf, directoryOf, newsOf, searchOf, shelvesOf, versionsOf } from '@/data/db/hub'
import {
  BUNDLE_ID,
  seedApp,
  seedNews,
  seedSource,
  seedVersion,
  SLUG,
  tagsUsedBy,
  withCatalogDb
} from '../../helpers/catalog-db.ts'

vi.mock('next/cache', async () => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { cacheTag: helpers.record, cacheLife: () => {} }
})

vi.mock('@/data/database', async (importOriginal) => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { ...(await importOriginal<typeof import('@/data/database')>()), handle: () => helpers.currentDb() }
})

const SECOND_ID = 'other.example'
const SECOND_SLUG = 'other'

const seedSecondSource = async (db: Parameters<Parameters<typeof withCatalogDb>[0]>[0]) => {
  await db.insert(sourcesTable).values({
    id: SECOND_ID,
    slug: SECOND_SLUG,
    url: `https://${SECOND_ID}/apps.json`,
    trust: 'community',
    name: 'Other Apps',
    appCount: 1,
    status: 'ok'
  })
}

describe('the hub queries carry the tags the indexer invalidates', () => {
  it.each([
    ['shelves', () => shelvesOf()],
    ['categories', () => categoriesOf()],
    ['directory', () => directoryOf({ page: 1 })],
    ['news', () => newsOf(10)]
  ])('%s is tagged for the catalogue', async (_name, run) => {
    await withCatalogDb(async () => {
      // The indexer calls `revalidateTag('catalog')` whenever anything changed. A tag that does not match is
      // invisible: the catalogue updates, the page keeps serving what it had, and nothing fails.
      expect(await tagsUsedBy(run)).toEqual(['catalog'])
    })
  })

  it('a canonical app carries its own tag and one per carrying source', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedSecondSource(db)
      await seedApp(db)
      await seedApp(db, { sourceId: SECOND_ID })
      await db.insert(catalogTable).values({
        bundleId: BUNDLE_ID,
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example', SECOND_ID],
        sourceCount: 2,
        name: 'Delta'
      })

      expect(await tagsUsedBy(() => canonicalAppOf(BUNDLE_ID))).toEqual([
        `app:${BUNDLE_ID}`,
        `source:${SLUG}`,
        `source:${SECOND_SLUG}`
      ])
    })
  })

  it('search is not cached at all', async () => {
    await withCatalogDb(async () => {
      // §7.2's table: a query string is not a tag, and a cached search is a search that goes stale for one
      // visitor and never for anyone else.
      expect(await tagsUsedBy(() => searchOf({ q: 'delta' }))).toEqual([])
    })
  })
})

describe('the hub reads the catalogue', () => {
  it('fills both shelves from the catalogue table', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await db.insert(catalogTable).values({
        bundleId: BUNDLE_ID,
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example'],
        sourceCount: 1,
        name: 'Delta',
        kinds: ['ipa'],
        latestDate: new Date('2026-09-01T00:00:00.000Z')
      })

      const shelves = await shelvesOf()

      expect(shelves.map((shelf) => shelf.kind)).toEqual(['recent', 'popular'])
      expect(shelves[0]?.listings[0]?.app.name).toBe('Delta')
      expect(shelves[0]?.listings[0]?.kinds).toEqual(['ipa'])
    })
  })

  it('lists a directory page with the total beside it', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedSecondSource(db)

      const page = await directoryOf({ page: 1 })

      expect(page.total).toBe(2)
      expect(page.sources.map((source) => source.slug)).toEqual([SLUG, SECOND_SLUG])
    })
  })

  it('never lists a blocked source in the directory', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { blocked: true })

      expect(await directoryOf({ page: 1 })).toEqual({ sources: [], total: 0 })
    })
  })

  it('reads a canonical app as the catalogue knows it, with every carrier', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedSecondSource(db)
      await seedApp(db)
      await seedApp(db, { sourceId: SECOND_ID })
      await db.insert(catalogTable).values({
        bundleId: BUNDLE_ID,
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example', SECOND_ID],
        sourceCount: 2,
        name: 'Delta',
        flags: ['tweaked']
      })

      const app = await canonicalAppOf(BUNDLE_ID)

      expect(app?.listing.app.name).toBe('Delta')
      expect(app?.description).toBe('An all-in-one emulator.')
      expect(app?.flags).toEqual(['tweaked'])
      expect(app?.carriers.map((carrier) => carrier.source.slug)).toEqual([SLUG, SECOND_SLUG])
      expect(app?.carriers[0]?.canonical).toBe(true)
      expect(app?.carriers[0]?.installHref).toBe(`/sources/${SLUG}/apps/com.rileytestut.Delta`)
    })
  })

  it('returns nothing for a bundle id nobody carries', async () => {
    await withCatalogDb(async () => {
      expect(await canonicalAppOf('com.example.nothing')).toBeNull()
    })
  })

  it('reads the canonical source’s version history', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await seedVersion(db, { version: '1.7', position: 0 })
      await seedVersion(db, { version: '1.6', position: 1 })
      await db.insert(catalogTable).values({
        bundleId: BUNDLE_ID,
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example'],
        sourceCount: 1,
        name: 'Delta'
      })

      expect((await versionsOf(BUNDLE_ID)).map((version) => version.version)).toEqual(['1.7', '1.6'])
    })
  })

  it('reads news across sources with the publisher’s name', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedNews(db, { identifier: 'one' })

      const items = await newsOf(10)

      expect(items[0]?.sourceSlug).toBe(SLUG)
      expect(items[0]?.sourceName).toBe('STiX Apps')
      expect(items[0]?.title).toBe('one')
    })
  })

  it('searches, and says where the next page starts', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await db.insert(catalogTable).values({
        bundleId: BUNDLE_ID,
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example'],
        sourceCount: 1,
        name: 'Delta'
      })

      const first = await searchOf({ q: 'delta', limit: 1 })

      expect(first.listings.map((listing) => listing.app.name)).toEqual(['Delta'])
      expect(first.total).toBe(1)
      // One result and a page of one: there is no next page, and the list has to know to stop asking.
      expect(first.nextOffset).toBeNull()
    })
  })
})
