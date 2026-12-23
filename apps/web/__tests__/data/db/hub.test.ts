import { describe, expect, it, vi } from 'vitest'
import { catalogTable } from '@altshelf/db/schema/catalog'
import { type SourceInsert, sourcesTable } from '@altshelf/db/schema/sources'
import { recomputeCatalog } from '@altshelf/db/write/recompute-catalog'
import {
  canonicalAppOf,
  categoriesOf,
  categoryFrontOf,
  directoryOf,
  newsOf,
  searchOf,
  shelvesOf,
  statsOf,
  topSourcesOf,
  versionsOf
} from '@/data/db/hub'
import { toApiListing } from '@/lib/api/views'
import {
  BUNDLE_ID,
  seedApp,
  seedDecided,
  seedNews,
  seedSource,
  seedVersion,
  SLUG,
  withCatalogDb
} from '../../helpers/catalog-db.ts'

vi.mock('@/data/database', async (importOriginal) => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { ...(await importOriginal<typeof import('@/data/database')>()), handle: () => helpers.currentDb() }
})

const SECOND_ID = 'other.example'
const SECOND_SLUG = 'other'

const seedSecondSource = async (
  db: Parameters<Parameters<typeof withCatalogDb>[0]>[0],
  options: Pick<SourceInsert, 'feedNsfw' | 'flags'> = {}
) => {
  await db.insert(sourcesTable).values({
    id: SECOND_ID,
    slug: SECOND_SLUG,
    url: `https://${SECOND_ID}/apps.json`,
    trust: 'community',
    name: 'Other Apps',
    appCount: 1,
    status: 'ok',
    ...options
  })
}

describe('the hub reads the catalogue', () => {
  it('answers the featured shelf first, then what is new, then what the most carry', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await db.insert(catalogTable).values({
        bundleId: BUNDLE_ID,
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example'],
        sourceCount: 1,
        name: 'Delta',
        subtitle: 'Classic games, one app',
        developer: 'Riley Testut',
        screenshots: [{ device: 'iphone', url: 'https://cdn.example.invalid/1.png', width: 100, height: 200 }],
        kinds: ['ipa'],
        category: 'games',
        latestDate: new Date('2026-09-01T00:00:00.000Z')
      })

      const shelves = await shelvesOf('all')

      // The catalogue row carries a screenshot, which is what puts it on the featured shelf (CONTEXT.md).
      expect(shelves.map((shelf) => shelf.kind)).toEqual(['featured', 'recent', 'popular'])
      const delta = shelves[0]?.listings[0]?.app
      expect(delta?.name).toBe('Delta')
      // A lockup is a name and a line under it (§19.6), and a Today card is a screenshot.
      expect(delta?.subtitle).toBe('Classic games, one app')
      expect(delta?.developer).toBe('Riley Testut')
      expect(delta?.screenshots).toHaveLength(1)
    })
  })

  it('adds one shelf per category among the largest, and none for a category with fewer than three apps', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      for (const suffix of ['one', 'two', 'three']) {
        await seedApp(db, { bundleId: `com.games.${suffix}`, name: suffix })
        await db.insert(catalogTable).values({
          bundleId: `com.games.${suffix}`,
          canonicalSourceId: 'stix.example',
          sourceIds: ['stix.example'],
          sourceCount: 1,
          name: suffix,
          category: 'games'
        })
      }
      await seedApp(db, { bundleId: 'com.tool', name: 'Tool' })
      await db.insert(catalogTable).values({
        bundleId: 'com.tool',
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example'],
        sourceCount: 1,
        name: 'Tool',
        category: 'utilities'
      })

      const shelves = await shelvesOf('all')
      const categories = shelves.flatMap((shelf) => (shelf.kind === 'category' ? [shelf.category] : []))

      expect(categories).toEqual(['games'])
      expect(
        shelves
          .at(-1)
          ?.listings.map((listing) => listing.app.name)
          .toSorted()
      ).toEqual(['one', 'three', 'two'])
    })
  })

  it('answers the top sources as source views, in the directory’s order', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { appCount: 3 })
      await seedSecondSource(db)

      expect((await topSourcesOf(12, 'all')).map((source) => source.slug)).toEqual([SLUG, SECOND_SLUG])
      expect((await topSourcesOf(1, 'all')).map((source) => source.slug)).toEqual([SLUG])
    })
  })

  it('answers the numbers strip with the date as an instant', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { lastFetchedAt: new Date('2026-09-04T12:00:00.000Z') })
      await seedApp(db)
      await db.insert(catalogTable).values({
        bundleId: BUNDLE_ID,
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example'],
        sourceCount: 1,
        name: 'Delta'
      })

      expect(await statsOf()).toEqual({
        sources: 1,
        apps: 1,
        lastIndexedAt: '2026-09-04T12:00:00.000Z',
        readAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/)
      })
    })
  })

  it('reads the carrier’s feed and archive addresses and the listing’s tint into the canonical app', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await seedVersion(db, {
        version: '1.7',
        position: 0,
        downloadUrl: 'https://cdn.example.invalid/1.7.ipa'
      })
      await db.insert(catalogTable).values({
        bundleId: BUNDLE_ID,
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example'],
        sourceCount: 1,
        name: 'Delta',
        tint: 'oklch(0.6 0.2 20)'
      })

      const app = await canonicalAppOf(BUNDLE_ID)

      expect(app?.carriers[0]?.feedUrl).toBe('https://stix.example/apps.json')
      expect(app?.carriers[0]?.downloadUrl).toBe('https://cdn.example.invalid/1.7.ipa')
      expect(app?.listing.app.tint).toBe('oklch(0.6 0.2 20)')
    })
  })

  it('reads the item’s tint into the news', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedNews(db, { identifier: 'one' })

      expect((await newsOf(10, 'all'))[0]?.tint).toBe('oklch(0.55 0.18 290)')
    })
  })

  it('answers the whole catalogue, newest first, for an empty query', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await seedApp(db, { bundleId: 'com.older', name: 'Older' })
      await db.insert(catalogTable).values({
        bundleId: BUNDLE_ID,
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example'],
        sourceCount: 1,
        name: 'Delta',
        latestDate: new Date('2026-09-01T00:00:00.000Z')
      })
      await db.insert(catalogTable).values({
        bundleId: 'com.older',
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example'],
        sourceCount: 1,
        name: 'Older',
        latestDate: new Date('2026-01-01T00:00:00.000Z')
      })

      const page = await searchOf({ q: '' })

      expect(page.listings.map((listing) => listing.app.name)).toEqual(['Delta', 'Older'])
      expect(page.total).toBe(2)
    })
  })

  it('lists a directory page with the total beside it', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedSecondSource(db)

      const page = await directoryOf({ page: 1 }, 'all')

      expect(page.total).toBe(2)
      expect(page.sources.map((source) => source.slug)).toEqual([SLUG, SECOND_SLUG])
    })
  })

  it('never lists a blocked source in the directory', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { blocked: true })

      expect(await directoryOf({ page: 1 }, 'all')).toEqual({ sources: [], total: 0 })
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

  // YouTube stood under Photo & Video while its own page said Other and linked to it.
  it('gives a canonical app the category its shelf has, not the one its feed declared', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db, { category: 'other' })
      await seedDecided(db, 'photo-video')

      expect((await canonicalAppOf(BUNDLE_ID))?.listing.app.category).toBe('photo-video')
    })
  })

  it('ranks a category’s sources by the category the hub decided', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db, { category: 'other' })
      await seedDecided(db, 'photo-video')

      expect((await categoryFrontOf('photo-video', 'all'))?.sources.map((source) => source.slug)).toEqual([SLUG])
      expect((await categoryFrontOf('photo-video', 'classic'))?.sources.map((source) => source.slug)).toEqual([SLUG])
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

      const items = await newsOf(10, 'all')

      expect(items[0]?.sourceSlug).toBe(SLUG)
      expect(items[0]?.sourceName).toBe('STiX Apps')
      expect(items[0]?.title).toBe('one')
      // The source as a view, so a card without a picture can stand the source's icon on the tint (2026-09-07).
      expect(items[0]?.source.slug).toBe(SLUG)
      expect(items[0]?.source.iconUrl).toBe('https://cdn.example.invalid/icon.png')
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

describe('the news and the apps they name', () => {
  it('resolves the app a news item names into the listing beneath the card', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await seedNews(db, { identifier: 'one' })

      const items = await newsOf(10, 'all')

      expect(items[0]?.listing?.app.bundleId).toBe(BUNDLE_ID)
    })
  })

  it('gives that listing the category the hub decided', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db, { category: 'other' })
      await seedDecided(db, 'photo-video')
      await seedNews(db, { identifier: 'one' })

      expect((await newsOf(10, 'all'))[0]?.listing?.app.category).toBe('photo-video')
    })
  })

  it('leaves the listing off an item whose app the source does not carry', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedNews(db, { identifier: 'one' })

      expect((await newsOf(10, 'all'))[0]?.listing).toBeUndefined()
    })
  })
})

describe('the Apps tab’s first page', () => {
  it('is twenty-four rows, so a page of raw feed icons stays inside the image budget', async () => {
    // Review against the preview, 2026-09-04: fifty rows of unoptimisable icons weighed five megabytes.
    await withCatalogDb(async (db) => {
      await seedSource(db)
      for (let index = 0; index < 25; index += 1) {
        await db.insert(catalogTable).values({
          bundleId: `com.example.app${index}`,
          canonicalSourceId: 'stix.example',
          sourceIds: ['stix.example'],
          sourceCount: 1,
          name: `App ${index}`,
          kinds: ['ipa']
        })
      }

      const first = await searchOf({ q: '', sort: 'recent' })

      expect(first.listings).toHaveLength(24)
      expect(first.nextOffset).toBe(24)
    })
  })
})

describe('the hub reads under a reader’s store (ADR 0043)', () => {
  const givenTwoRows = async (db: Parameters<Parameters<typeof withCatalogDb>[0]>[0]) => {
    await seedSource(db, { appCount: 2 })
    await seedApp(db, { kinds: ['ipa'] })
    await seedApp(db, { bundleId: 'com.example.market', name: 'Market', kinds: ['pal'] })
    await db.insert(catalogTable).values({
      bundleId: BUNDLE_ID,
      canonicalSourceId: 'stix.example',
      sourceIds: ['stix.example'],
      sourceCount: 1,
      name: 'Delta',
      screenshots: [{ device: 'iphone', url: 'https://cdn.example.invalid/1.png', width: 100, height: 200 }],
      kinds: ['ipa'],
      category: 'games',
      latestDate: new Date('2026-09-01T00:00:00.000Z')
    })
    await db.insert(catalogTable).values({
      bundleId: 'com.example.market',
      canonicalSourceId: 'stix.example',
      sourceIds: ['stix.example'],
      sourceCount: 1,
      name: 'Market',
      screenshots: [{ device: 'iphone', url: 'https://cdn.example.invalid/2.png', width: 100, height: 200 }],
      kinds: ['pal'],
      category: 'utilities',
      latestDate: new Date('2026-08-01T00:00:00.000Z')
    })
  }

  it('shelves only what the store can install', async () => {
    await withCatalogDb(async (db) => {
      await givenTwoRows(db)

      const names = (shelf: Awaited<ReturnType<typeof shelvesOf>>, kind: string) =>
        shelf.find((entry) => entry.kind === kind)?.listings.map((listing) => listing.app.name)

      expect(names(await shelvesOf('pal'), 'featured')).toEqual(['Market'])
      expect(names(await shelvesOf('pal'), 'recent')).toEqual(['Market'])
      expect(names(await shelvesOf('all'), 'recent')).toEqual(['Delta', 'Market'])
    })
  })

  it('offers only the categories with something the store can install', async () => {
    await withCatalogDb(async (db) => {
      await givenTwoRows(db)

      expect((await categoriesOf('pal')).map((category) => category.id)).toEqual(['utilities'])
      expect((await categoriesOf('all')).map((category) => category.id)).toEqual(['games', 'utilities'])
    })
  })

  it('answers a category page for the store, and nothing for a category with nothing in it at all', async () => {
    await withCatalogDb(async (db) => {
      await givenTwoRows(db)

      const games = await categoryFrontOf('games', 'pal')
      expect(games?.recent).toEqual([])
      expect((await categoryFrontOf('games', 'all'))?.recent.map((listing) => listing.app.name)).toEqual(['Delta'])
      expect(await categoryFrontOf('lifestyle', 'all')).toBeNull()
    })
  })

  it.each(['feather', 'livecontainer'] as const)('searches only what %s can install', async (store) => {
    await withCatalogDb(async (db) => {
      await givenTwoRows(db)

      const page = await searchOf({ q: '', store })

      expect(page.listings.map((listing) => listing.app.name)).toEqual(['Delta'])
    })
  })

  it('counts a source’s apps for the store in the top sources and the directory', async () => {
    await withCatalogDb(async (db) => {
      await givenTwoRows(db)
      await seedSecondSource(db)

      expect((await topSourcesOf(12, 'pal')).map((source) => [source.slug, source.appCount])).toEqual([[SLUG, 1]])
      const page = await directoryOf({ page: 1 }, 'pal')
      expect(page.total).toBe(1)
      expect(page.sources.map((source) => source.appCount)).toEqual([1])
      expect((await directoryOf({ page: 1 }, 'all')).total).toBe(2)
    })
  })

  it('names the app under a news item only when the store can install it', async () => {
    await withCatalogDb(async (db) => {
      await givenTwoRows(db)
      await seedNews(db, { identifier: 'about-delta' })

      expect((await newsOf(10, 'pal'))[0]?.listing).toBeUndefined()
      expect((await newsOf(10, 'all'))[0]?.listing?.app.name).toBe('Delta')
    })
  })
})

describe('the hub’s labels', () => {
  const row = {
    bundleId: BUNDLE_ID,
    canonicalSourceId: 'stix.example',
    sourceIds: ['stix.example'],
    sourceCount: 1,
    name: 'Delta',
    kinds: ['ipa']
  }
  const found = async () => (await searchOf({ q: '' })).listings[0]?.app

  it('shows the labels the run decided, and blurs only a mature app', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await db.insert(catalogTable).values({ ...row, labels: ['mature', 'beta'] })

      expect(await found()).toMatchObject({ labels: ['mature', 'beta'], sensitive: true })
    })

    await withCatalogDb(async (db) => {
      await seedSource(db)
      await db.insert(catalogTable).values({ ...row, labels: ['tweaked'] })

      const app = await found()
      expect(app?.labels).toEqual(['tweaked'])
      expect(app?.sensitive).toBeUndefined()
    })
  })

  it('answers a search with one word on whether an app is a beta', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await db.insert(catalogTable).values([
        { ...row, name: 'Beta build', labels: ['beta'] },
        { ...row, bundleId: 'com.example.release', name: 'Release', labels: [] }
      ])

      const page = await searchOf({ q: '', sort: 'name' })

      expect(page.listings.map(toApiListing)).toMatchObject([
        { name: 'Beta build', beta: true, labels: ['beta'] },
        { name: 'Release', beta: false, labels: [] }
      ])
    })
  })

  it('does not blur the recommended copy for what another carrier is flagged with', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await db.insert(catalogTable).values({ ...row, flags: ['nsfw'], labels: [] })

      const app = await found()
      expect(app?.labels).toEqual([])
      expect(app?.sensitive).toBeUndefined()
    })
  })

  // The build that follows a release reads a snapshot an earlier one wrote, and its rows have no labels yet.
  it('keeps the blur of a flagged app no run has decided about', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await db.insert(catalogTable).values({ ...row, flags: ['nsfw'] })

      expect(await found()).toMatchObject({ labels: ['mature'], sensitive: true })
    })
  })

  // The page reads the recommended copy, and until its feed is read again nothing on that copy says it is mature.
  it('keeps that blur on the app’s own page, beside the copy’s own labels', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { flags: [] })
      await seedSecondSource(db, { flags: ['nsfw'] })
      await seedApp(db, { kinds: ['pal'] })
      await seedApp(db, { sourceId: SECOND_ID })
      await db
        .insert(catalogTable)
        .values({ ...row, sourceIds: ['stix.example', SECOND_ID], sourceCount: 2, flags: ['nsfw'] })

      expect((await found())?.sensitive).toBe(true)
      expect((await canonicalAppOf(BUNDLE_ID))?.listing.app).toMatchObject({
        labels: ['mature', 'pal-only'],
        sensitive: true
      })
    })
  })

  it('keeps it on the shelf and the page after a run that could not read the recommended feed', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { flags: [], lastChangedAt: new Date('2026-09-01T00:00:00.000Z') })
      await seedSecondSource(db, { flags: ['nsfw'] })
      await seedApp(db)
      await seedApp(db, { sourceId: SECOND_ID })

      await recomputeCatalog(db, [BUNDLE_ID])

      expect(await found()).toMatchObject({ labels: ['mature'], sensitive: true })
      expect((await canonicalAppOf(BUNDLE_ID))?.listing.app).toMatchObject({ labels: ['mature'], sensitive: true })
    })
  })

  it('gives a canonical app its own source’s labels, and every carrier the labels of its copy', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { flags: [] })
      await seedSecondSource(db, { feedNsfw: true })
      await seedApp(db)
      await seedApp(db, { sourceId: SECOND_ID })
      await db.insert(catalogTable).values({ ...row, sourceIds: ['stix.example', SECOND_ID], sourceCount: 2 })

      const app = await canonicalAppOf(BUNDLE_ID)

      expect(app?.listing.app.labels).toEqual([])
      expect(app?.listing.app.sensitive).toBeUndefined()
      expect(app?.carriers.map((carrier) => carrier.labels)).toEqual([[], ['mature']])
    })
  })

  it('labels the app under a news item by the source that published it', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { flags: ['nsfw'] })
      await seedApp(db)
      await seedNews(db, { identifier: 'one' })

      expect((await newsOf(10, 'all'))[0]?.listing?.app).toMatchObject({ labels: ['mature'], sensitive: true })
    })
  })
})
