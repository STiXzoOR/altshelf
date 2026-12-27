import { afterEach, describe, expect, it, vi } from 'vitest'
import { today } from '@altshelf/db/repository/today'
import { appsTable } from '@altshelf/db/schema/apps'
import { catalogTable } from '@altshelf/db/schema/catalog'
import { fetchLogTable } from '@altshelf/db/schema/fetch-log'
import { newsTable } from '@altshelf/db/schema/news'
import { type SourceInsert, sourcesTable } from '@altshelf/db/schema/sources'
import { versionsTable } from '@altshelf/db/schema/versions'
import { recomputeCatalog } from '@altshelf/db/write/recompute-catalog'
import { canonicalAppOf, versionsOf } from '@/data/db/hub/apps'
import { appChangesOf, sourceChangesOf, sourceIdsOf, storyChangesOf } from '@/data/db/hub/changes'
import { directoryOf, topSourcesOf } from '@/data/db/hub/directory'
import { healthOf } from '@/data/db/hub/health'
import { searchOf } from '@/data/db/hub/search'
import { categoriesOf, categoryFrontOf, emulatorsOf, shelvesOf, statsOf } from '@/data/db/hub/shelves'
import { newsOf, storyOf } from '@/data/db/hub/stories'
import { todayOf } from '@/data/db/hub/today'
import { instantOf } from '@/data/db/instant'
import type { CategoryScope } from '@/data/hub-types'
import { toApiListing } from '@/lib/api/views'
import { pickDaily } from '@/lib/daily'
import type { StoreFilter } from '@/modules/shell/preferences'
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

/** So many catalogue rows in one category. */
const seedCategory = async (
  db: Parameters<Parameters<typeof withCatalogDb>[0]>[0],
  category: string,
  count: number
) => {
  for (let index = 0; index < count; index += 1) {
    await db.insert(catalogTable).values({
      bundleId: `com.${category}.${index}`,
      canonicalSourceId: 'stix.example',
      sourceIds: ['stix.example'],
      sourceCount: 1,
      name: `${category} ${index}`,
      category,
      kinds: ['ipa']
    })
  }
}

afterEach(() => {
  vi.unstubAllEnvs()
})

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

  it('adds one shelf per category, the largest first, and none for a category with fewer than six apps', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedCategory(db, 'games', 7)
      await seedCategory(db, 'social', 6)
      await seedCategory(db, 'utilities', 5)

      const shelves = await shelvesOf('all')
      const categories = shelves.flatMap((shelf) => (shelf.kind === 'category' ? [shelf.category] : []))

      expect(categories).toEqual(['games', 'social'])
      expect(shelves.at(-1)?.listings).toHaveLength(6)
    })
  })

  it('answers the shelves of everything but games, and of games alone', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedCategory(db, 'games', 6)
      await seedCategory(db, 'social', 6)

      const categoriesIn = async (scope: CategoryScope) =>
        [...new Set((await shelvesOf('all', scope)).flatMap((shelf) => shelf.listings))].map(
          (listing) => listing.app.category
        )
      const apps = await shelvesOf('all', { except: 'games' })
      const games = await shelvesOf('all', { only: 'games' })

      expect(new Set(await categoriesIn({ except: 'games' }))).toEqual(new Set(['social']))
      expect(apps.map((shelf) => shelf.kind)).toEqual(['featured', 'recent', 'popular', 'category'])
      expect(new Set(await categoriesIn({ only: 'games' }))).toEqual(new Set(['games']))
      // One category needs no shelf that says so again.
      expect(games.map((shelf) => shelf.kind)).toEqual(['featured', 'recent', 'popular'])
    })
  })

  it('answers the emulators as listings', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedCategory(db, 'games', 2)
      await db.insert(catalogTable).values({
        bundleId: 'com.emulator',
        canonicalSourceId: 'stix.example',
        sourceIds: ['stix.example'],
        sourceCount: 1,
        name: 'Emulator',
        category: 'games',
        emulator: true,
        kinds: ['ipa']
      })

      expect((await emulatorsOf('all', 5)).map((listing) => listing.app.name)).toEqual(['Emulator'])
      expect(await emulatorsOf('pal', 5)).toEqual([])
      expect(await emulatorsOf('all', 0)).toEqual([])
    })
  })

  it('measures what is new against the last run, so a feed’s mistaken date leads no shelf', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { lastFetchedAt: new Date('2026-09-04T12:00:00.000Z') })
      for (const [name, date] of [
        ['Now', '2026-09-04'],
        ['Mistaken', '2036-01-01']
      ] as const) {
        await db.insert(catalogTable).values({
          bundleId: `com.${name}`,
          canonicalSourceId: 'stix.example',
          sourceIds: ['stix.example'],
          sourceCount: 1,
          name,
          category: 'games',
          latestDate: new Date(date)
        })
      }

      const recent = (await shelvesOf('all')).find((shelf) => shelf.kind === 'recent')

      expect(recent?.listings.map((listing) => listing.app.name)).toEqual(['Now'])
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
        lastIndexedAt: '2026-09-04T12:00:00.000Z'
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
      // The copy's own, which is all that a store can be told of it.
      expect(app?.carriers[0]?.kinds).toEqual(['ipa'])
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

  it('finds a source by its words, and gives its line and whether it is mature', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { feedNsfw: true })
      await seedSecondSource(db)

      const page = await directoryOf({ page: 1, query: 'by stix', isTiered: true }, 'all')

      expect(page.total).toBe(1)
      expect(page.sources[0]).toMatchObject({ slug: SLUG, subtitle: 'Apps by STiX', sensitive: true })
    })
  })

  it('never lists a blocked source in the directory', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { blocked: true })

      expect(await directoryOf({ page: 1 }, 'all')).toEqual({ sources: [], total: 0 })
    })
  })

  it('takes a carrier’s size of nothing for no size', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await db.update(appsTable).set({ size: 0 })
      await recomputeCatalog(db, [BUNDLE_ID])

      const app = await canonicalAppOf(BUNDLE_ID)
      expect(app?.carriers).toHaveLength(1)
      expect(app?.carriers[0]).not.toHaveProperty('size')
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
        name: 'Delta'
      })

      const app = await canonicalAppOf(BUNDLE_ID)

      expect(app?.listing.app.name).toBe('Delta')
      expect(app?.description).toBe('An all-in-one emulator.')
      expect(app?.carriers.map((carrier) => carrier.source.slug)).toEqual([SLUG, SECOND_SLUG])
      expect(app?.carriers[0]?.canonical).toBe(true)
      expect(app?.carriers[0]?.installHref).toBe(`/sources/${SLUG}/apps/com.rileytestut.Delta`)
    })
  })

  it('says what a canonical app may ask for, whether it is an emulator, and how many versions there are', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await seedVersion(db, { version: '1.7', position: 0 })
      await seedVersion(db, { version: '1.6', position: 1 })
      await recomputeCatalog(db, [BUNDLE_ID])

      const app = await canonicalAppOf(BUNDLE_ID)

      expect(app?.privacy).toEqual({ NSCameraUsageDescription: 'To scan.' })
      expect(app?.isEmulator).toBe(true)
      expect(app?.versionCount).toBe(2)
      expect(app).not.toHaveProperty('lastReachedAt')
    })
  })

  it('says when the recommended source was last read, once it no longer can be', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { status: 'error', consecutiveFailures: 2 })
      await seedApp(db)
      await db.insert(fetchLogTable).values([
        { sourceId: 'stix.example', at: new Date('2026-09-01T00:00:00.000Z'), status: 'unchanged' },
        { sourceId: 'stix.example', at: new Date('2026-09-03T00:00:00.000Z'), status: 'http-error' }
      ])
      await recomputeCatalog(db, [BUNDLE_ID])

      expect((await canonicalAppOf(BUNDLE_ID))?.lastReachedAt).toBe('2026-09-01T00:00:00.000Z')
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

  it('finds sources beside the apps, on the first page of a search for words alone', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedSecondSource(db)

      const found = await searchOf({ q: 'apps' })
      expect(found.sources?.map((source) => source.slug)).toEqual([SLUG, SECOND_SLUG])
      expect(found.sourcesTotal).toBe(2)
      expect((await searchOf({ q: 'apps', limit: 1 })).sources).toHaveLength(1)

      // A filter is about apps, the next page has them already, and no words name no source.
      for (const query of [
        { q: 'apps', category: 'games' },
        { q: 'apps', source: SLUG },
        { q: 'apps', offset: 24 },
        { q: '' }
      ]) {
        expect((await searchOf(query)).sources).toBeUndefined()
      }
    })
  })

  it('says so where the names are only near what was typed', async () => {
    await withCatalogDb(async (db) => {
      await seedDecided(db, 'games')

      expect((await searchOf({ q: 'delda' })).isLoose).toBe(true)
      expect((await searchOf({ q: 'delt' })).isLoose).toBeUndefined()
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

describe('one item of the news', () => {
  it('is read by its source’s slug and its own name, with the app it is about', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await seedNews(db, { identifier: 'v1/2' })

      const story = await storyOf(SLUG, 'v1/2', 'all')

      expect(story).toMatchObject({ id: 'v1/2', sourceSlug: SLUG, sourceName: 'STiX Apps' })
      expect(story?.listing?.app.bundleId).toBe(BUNDLE_ID)
      expect(story?.getFrom).toBe(SLUG)
      expect(story).not.toHaveProperty('sensitive')
    })
  })

  it('covers the app’s icon where the catalogue’s copy is mature, though its own source is not', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await seedDecided(db, 'games')
      await db.update(catalogTable).set({ labels: ['mature'] })
      await seedNews(db, { identifier: 'one' })

      const story = await storyOf(SLUG, 'one', 'all')

      expect(story?.sensitive).toBe(true)
      expect(story?.listing?.app.sensitive).toBe(true)
      expect(story?.listing?.app.labels).toContain('mature')
    })
  })

  it('has one address for a story that several carry: the one of the source News credits', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await db.update(sourcesTable).set({ trust: 'unverified', origins: ['altstore-pal-trusted'] })
      await db
        .insert(sourcesTable)
        .values({ id: SECOND_ID, slug: 'a-mirror', url: `https://${SECOND_ID}/apps.json`, trust: 'unverified' })
      await seedNews(db, { identifier: 'one', title: 'Out now' })
      await db
        .insert(newsTable)
        .values((await db.select().from(newsTable)).map((row) => ({ ...row, sourceId: SECOND_ID, identifier: 'copy' })))

      expect(await storyChangesOf()).toEqual([{ slug: SLUG, id: 'one', changed: expect.any(String) }])
      expect((await storyOf('a-mirror', 'copy', 'all'))?.original).toEqual({ slug: SLUG, id: 'one' })
      expect((await storyOf(SLUG, 'one', 'all'))?.original).toEqual({ slug: SLUG, id: 'one' })
    })
  })

  it('gets the app from the recommended source where its own does not say how it installs', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db, { kinds: [] })
      await seedDecided(db, 'games')
      await db.update(catalogTable).set({ kinds: ['ipa'] })
      await seedNews(db, { identifier: 'one' })

      const story = await storyOf(SLUG, 'one', 'all')

      expect(story?.listing?.kinds).toEqual(['ipa'])
      expect(story).not.toHaveProperty('getFrom')
    })
  })

  it('names no app that no store installs, whose row would have no Get', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db, { kinds: ['deb'] })
      await seedNews(db, { identifier: 'one' })

      expect(await storyOf(SLUG, 'one', 'all')).not.toHaveProperty('listing')
    })
  })

  it('is nothing where the source has no such item', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)

      expect(await storyOf(SLUG, 'nothing', 'all')).toBeNull()
    })
  })

  it('is marked for the blur, alone and in the list, when its source is mature', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { flags: ['nsfw'] })
      await seedNews(db, { identifier: 'one' })

      expect((await storyOf(SLUG, 'one', 'all'))?.sensitive).toBe(true)
      expect((await newsOf(10, 'all'))[0]?.sensitive).toBe(true)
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

      expect((await categoryFrontOf('games', 'pal'))?.total).toBe(0)
      const games = await categoryFrontOf('games', 'all')
      expect(games?.total).toBe(1)
      expect(games?.popular.map((listing) => listing.app.name)).toEqual(['Delta'])
      expect(await categoryFrontOf('lifestyle', 'all')).toBeNull()
    })
  })

  it('features six apps at most', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      for (let index = 0; index < 8; index += 1) {
        await db.insert(catalogTable).values({
          bundleId: `com.app${String(index)}`,
          canonicalSourceId: 'stix.example',
          name: `App ${String(index)}`,
          category: 'utilities',
          screenshots: [{ url: 'https://cdn.example.invalid/1.png', width: 100, height: 200 }]
        })
      }

      expect((await shelvesOf('all'))[0]?.listings).toHaveLength(6)
    })
  })

  it('leads a page with nothing whose feed dates it in the future, while anything else may lead', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { lastFetchedAt: new Date('2026-09-04T12:00:00.000Z') })
      for (const [name, date] of [
        ['Mistaken', '2036-01-01'],
        ['New', '2026-09-04']
      ] as const) {
        await db.insert(catalogTable).values({
          bundleId: `com.${name}`,
          canonicalSourceId: 'stix.example',
          name,
          category: 'utilities',
          screenshots: [{ url: 'https://cdn.example.invalid/1.png', width: 100, height: 200 }],
          latestDate: new Date(date)
        })
      }

      expect((await categoryFrontOf('utilities', 'all'))?.featured[0]?.app.name).toBe('New')
      expect((await shelvesOf('all'))[0]?.listings[0]?.app.name).toBe('New')
    })
  })

  it('lists a category by how many sources carry each app, with what a feed dates in the future as undated', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { lastFetchedAt: new Date('2026-09-04T12:00:00.000Z') })
      for (const [name, sourceCount, date] of [
        ['Mistaken', 1, '2036-01-01'],
        ['Carried', 9, '2026-01-01'],
        ['New', 2, '2026-09-04']
      ] as const) {
        await db.insert(catalogTable).values({
          bundleId: `com.${name}`,
          canonicalSourceId: 'stix.example',
          sourceIds: ['stix.example'],
          sourceCount,
          name,
          category: 'utilities',
          latestDate: new Date(date)
        })
      }
      const namesBy = async (sort: 'sources' | 'recent') =>
        (await searchOf({ q: '', category: 'utilities', sort })).listings.map((listing) => listing.app.name)

      expect(await namesBy('sources')).toEqual(['Carried', 'New', 'Mistaken'])
      expect(await namesBy('recent')).toEqual(['New', 'Carried', 'Mistaken'])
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

describe('the instant a page is measured against (ADR 0048)', () => {
  const INDEXED = new Date('2026-09-04T12:00:00.000Z')

  it('is when the catalogue was last indexed, and nothing before the first run', async () => {
    await withCatalogDb(async (db) => {
      expect(await instantOf()).toBeNull()

      await seedSource(db, { lastFetchedAt: INDEXED })
      expect(await instantOf()).toEqual(INDEXED)
    })
  })

  it('keeps an item dated after it out of the news, though the page is rendered later', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { lastFetchedAt: INDEXED })
      await seedNews(db, { identifier: 'before', date: new Date('2026-09-04T00:00:00.000Z') })
      await seedNews(db, { identifier: 'after', date: new Date('2026-09-05T00:00:00.000Z') })

      expect((await newsOf(10, 'all')).map((item) => item.id)).toEqual(['before'])
    })
  })
})

describe('today (redesign spec §7.6)', () => {
  type Db = Parameters<Parameters<typeof withCatalogDb>[0]>[0]
  const INDEXED = new Date('2026-10-18T11:44:00.000Z')
  const SOURCES = ['alpha', 'bravo', 'charlie'] as const

  /** Three sources that each qualify for all three cards, so the day is what decides, but for what `differs` says. */
  const givenThree = async (
    db: Db,
    lastFetchedAt: Date | null,
    differs: (index: number) => Partial<SourceInsert> = () => ({})
  ) => {
    for (const [index, id] of SOURCES.entries()) {
      const bundleIds = ['one', 'two', 'three'].map((name) => `com.${id}.${name}`)
      await db.insert(sourcesTable).values({
        id,
        slug: id,
        url: `https://${id}.example/apps.json`,
        trust: 'community',
        name: id,
        headerUrl: `https://cdn.example.invalid/${id}.png`,
        tint: 'oklch(0.7 0.1 200)',
        featuredApps: bundleIds,
        appCount: 3,
        status: 'ok',
        lastFetchedAt,
        ...differs(index)
      })
      for (const bundleId of bundleIds) {
        await db.insert(appsTable).values({ sourceId: id, bundleId, name: bundleId, kinds: ['ipa'] })
        await db.insert(catalogTable).values({
          bundleId,
          canonicalSourceId: id,
          sourceIds: [id],
          sourceCount: 1,
          name: bundleId,
          kinds: ['ipa'],
          labels: [],
          latestDate: new Date(Date.UTC(2026, 9, 10 + index))
        })
      }
      await db.insert(newsTable).values({
        sourceId: id,
        identifier: `news-${id}`,
        title: `News from ${id}`,
        date: new Date(Date.UTC(2026, 9, 15 + index)),
        imageUrl: 'https://cdn.example.invalid/news.png',
        appBundleId: `com.${id}.one`
      })
    }
  }

  /** One PAL app in a source, for which AltStore Classic, SideStore and Feather's Add refuse all of it. */
  const givenPalAppIn = async (db: Db, sourceId: string) => {
    await db.insert(appsTable).values({
      sourceId,
      bundleId: `com.${sourceId}.market`,
      name: 'Market',
      kinds: ['pal'],
      marketplaceId: '1234567890'
    })
  }

  /** Gives every app what the catalogue's featured shelf asks for. */
  const givenFeatured = async (db: Db, subtitle: string | null = 'A line of its own') => {
    await db
      .update(catalogTable)
      .set({ subtitle, screenshots: [{ url: 'https://cdn.example.invalid/1.png', width: 1170, height: 2532 }] })
  }

  it('leads with the newest story, and only two of one date take turns', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      for (const day of ['2026-10-18', '2026-10-19', '2026-10-20']) {
        vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
        expect((await todayOf('all')).feature?.item.id).toBe('news-charlie')
      }

      await db.update(newsTable).set({ date: new Date('2026-10-17T00:00:00.000Z') })
      const ids = SOURCES.map((id) => `news-${id}`)
      for (const day of ['2026-10-18', '2026-10-19', '2026-10-20']) {
        vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
        expect((await todayOf('all')).feature?.item.id).toBe(pickDaily(ids, day))
      }
    })
  })

  describe('and the sources a store’s own list names', () => {
    const VOUCHED = { origins: ['seed', 'altstore-pal-trusted'] }
    const DAYS = ['2026-10-18', '2026-10-19', '2026-10-20', '2026-10-21']

    it('fill every card while they can, though another source is newer', async () => {
      await withCatalogDb(async (db) => {
        // Charlie has the newest story, and would have a turn on each of the others.
        await givenThree(db, INDEXED, (index) => (index < 2 ? VOUCHED : {}))
        await givenFeatured(db)

        for (const day of DAYS) {
          vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
          const front = await todayOf('all')

          expect(front.feature?.item.id).toBe('news-bravo')
          // Bravo's story leads, so the spotlight goes to the one source left.
          expect(front.picks?.source.slug).toBe('alpha')
          expect(front.spotlight?.source.slug).toBe('charlie')
          expect(front.app?.app.bundleId).toMatch(/^com\.(alpha|bravo)\./)
          expect(front.topSources.map((source) => source.slug)).toEqual(['alpha', 'bravo', 'charlie'])
        }
      })
    })

    it('share the feature and the app card with a store’s own source, which comes first only between two', async () => {
      await withCatalogDb(async (db) => {
        // Alpha is a store's own, and has the oldest story and the oldest apps.
        await givenThree(db, INDEXED, (index) => (index === 0 ? { trust: 'official' } : VOUCHED))
        await givenFeatured(db)
        await db.update(sourcesTable).set({ featuredApps: [] })

        const apps = new Set<string | undefined>()
        for (let day = 18; day < 31; day += 1) {
          vi.stubEnv('ALTSHELF_NOW', `2026-10-${day}T09:00:00Z`)
          const front = await todayOf('all')

          expect(front.feature?.item.id).toBe('news-charlie')
          expect(front.topSources[0]?.slug).toBe('alpha')
          apps.add(front.app?.app.bundleId.split('.')[1])
        }
        expect(apps).toContain('charlie')

        await db.update(newsTable).set({ date: new Date('2026-10-17T00:00:00.000Z') })
        for (const day of DAYS) {
          vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
          expect((await todayOf('all')).feature?.item.id).toBe('news-alpha')
        }
      })
    })

    it('leave a card to the rest when they have nothing for it', async () => {
      await withCatalogDb(async (db) => {
        await givenThree(db, INDEXED, (index) => (index === 0 ? { ...VOUCHED, headerUrl: null, featuredApps: [] } : {}))
        // The others' stories again, and none of alpha's.
        const stories = await db.select().from(newsTable)
        await db.delete(newsTable)
        await db.insert(newsTable).values(stories.filter((story) => story.sourceId === 'charlie'))
        // Two apps are too few for a list.
        const listed = await db.select().from(appsTable)
        await db.delete(appsTable)
        await db.insert(appsTable).values(listed.filter((entry) => entry.bundleId !== 'com.alpha.three'))

        const front = await todayOf('all')

        expect(front.feature?.item.id).toBe('news-charlie')
        expect(front.picks?.source.slug).toBe('bravo')
        expect(front.spotlight?.source.slug).toBe('charlie')
      })
    })

    it('take turns with a store’s own source at the picks, which would else be one source’s for good', async () => {
      await withCatalogDb(async (db) => {
        await givenThree(db, INDEXED, (index) => (index === 0 ? { trust: 'official' } : index === 1 ? VOUCHED : {}))
        await db.delete(newsTable)
        await db.update(sourcesTable).set({ headerUrl: null })

        const shown = new Set<string | undefined>()
        for (const day of DAYS) {
          vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
          shown.add((await todayOf('all')).picks?.source.slug)
        }

        expect([...shown].toSorted()).toEqual(['alpha', 'bravo'])
      })
    })
  })

  it('shows no app on two of its cards, and no source on two while there are others', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      await givenFeatured(db)
      // Every source carries the others' apps too, as mirrors do.
      for (const id of SOURCES) {
        for (const other of SOURCES.filter((entry) => entry !== id)) {
          await db
            .insert(appsTable)
            .values({ sourceId: id, bundleId: `com.${other}.two`, name: `com.${other}.two`, kinds: ['ipa'] })
        }
      }
      await db
        .update(sourcesTable)
        .set({ featuredApps: ['alpha', 'bravo', 'charlie'].flatMap((id) => [`com.${id}.two`, `com.${id}.one`]) })

      for (let day = 18; day < 31; day += 1) {
        vi.stubEnv('ALTSHELF_NOW', `2026-10-${day}T09:00:00Z`)
        const front = await todayOf('all')
        const apps = [
          front.feature?.listing,
          front.app,
          ...(front.picks?.listings ?? []),
          ...(front.spotlight?.featured ?? [])
        ].flatMap((listing) => listing?.app.bundleId ?? [])
        const slugs = [front.feature?.item.sourceSlug, front.picks?.source.slug, front.spotlight?.source.slug]

        expect(new Set(apps).size, `${day}`).toBe(apps.length)
        expect(new Set(slugs).size, `${day}`).toBe(3)
      }
    })
  })

  it('keeps both cards full where sources feature the same apps, and shows each app once', async () => {
    await withCatalogDb(async (db) => {
      const shared = Array.from({ length: 5 }, (_, index) => `com.shared.${index}`)
      // Only one of them can be in the spotlight, which so is the picks' own source on some days.
      await givenThree(db, INDEXED, (index) => ({ featuredApps: shared, ...(index === 1 ? {} : { headerUrl: null }) }))
      await db.delete(newsTable)
      for (const sourceId of SOURCES) {
        await db
          .insert(appsTable)
          .values(shared.map((bundleId) => ({ sourceId, bundleId, name: bundleId, kinds: ['ipa'] })))
      }

      for (const day of ['2026-10-18', '2026-10-19', '2026-10-20']) {
        vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
        const front = await todayOf('all')
        const picked = front.picks?.listings.map((listing) => listing.app.bundleId) ?? []
        const lit = front.spotlight?.featured.map((listing) => listing.app.bundleId) ?? []

        expect(front.spotlight?.source.slug, day).toBe('bravo')
        expect(front.picks?.source.slug, day).not.toBe('bravo')
        expect([picked.length, lit.length].toSorted(), day).toEqual([3, 5])
        expect(new Set([...picked, ...lit]).size, day).toBe(8)
      }
    })
  })

  it('goes on to the seventh app that is vouched for before any that is not', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED, (index) => (index < 2 ? { origins: ['altstore-pal-trusted'] } : {}))
      await db.delete(newsTable)
      await db.insert(catalogTable).values({
        bundleId: 'com.alpha.old',
        canonicalSourceId: 'alpha',
        sourceIds: ['alpha'],
        sourceCount: 1,
        name: 'Old',
        kinds: ['ipa'],
        labels: [],
        latestDate: new Date('2024-01-01T00:00:00.000Z')
      })
      await givenFeatured(db)

      expect((await todayOf('all')).app?.app.bundleId).toBe('com.alpha.old')
    })
  })

  it('has one story of each source, while the list of news stays whole', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      await db.insert(newsTable).values(
        Array.from({ length: 6 }, (_, index) => ({
          sourceId: 'charlie',
          identifier: `more-${index}`,
          title: `More ${index}`,
          date: new Date(Date.UTC(2026, 9, 17, index + 1))
        }))
      )

      expect((await todayOf('all')).news.map((item) => item.id)).toEqual(['more-5', 'news-bravo', 'news-alpha'])
      expect(await newsOf(20, 'all')).toHaveLength(9)
    })
  })

  it('offers six sources to start with', async () => {
    await withCatalogDb(async (db) => {
      for (let index = 0; index < 8; index += 1) {
        const id = `source-${index}`
        await db.insert(sourcesTable).values({
          id,
          slug: id,
          name: id,
          url: `https://${id}.example`,
          trust: 'community',
          status: 'ok',
          appCount: 1
        })
      }

      expect((await todayOf('all')).topSources).toHaveLength(6)
    })
  })

  it('says whether a source chose its picks, or they are its newest', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      expect((await todayOf('all')).picks?.isOwnChoice).toBe(true)

      await db.update(sourcesTable).set({ featuredApps: [] })
      const picks = (await todayOf('all')).picks
      expect(picks?.isOwnChoice).toBe(false)
      expect(picks?.listings).toHaveLength(3)
    })
  })

  it('hands over the recommended copy where the story’s own source does not say how its copy installs', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      expect((await todayOf('all')).feature?.getFrom).toBe('charlie')

      await db.update(appsTable).set({ kinds: [] })
      const feature = (await todayOf('all')).feature

      expect(feature?.item.id).toBe('news-charlie')
      expect(feature?.listing.kinds).toEqual(['ipa'])
      expect(feature).not.toHaveProperty('getFrom')
    })
  })

  describe('and a story about an app that another source has too', () => {
    const STORY_APP = 'com.charlie.one'

    /** Charlie has the story, and alpha the recommended copy of the app it is about. Each copy has an archive. */
    const givenRecommendedElsewhere = async (db: Db, hrefs: Partial<Record<'alpha' | 'charlie', string>> = {}) => {
      await givenThree(db, INDEXED)
      await db.insert(appsTable).values({ sourceId: 'alpha', bundleId: STORY_APP, name: 'One', kinds: ['ipa'] })
      const recommended = { canonicalSourceId: 'alpha', sourceIds: ['alpha', 'charlie'], sourceCount: 2 }
      await db
        .insert(catalogTable)
        .values({ bundleId: STORY_APP, name: 'One', ...recommended })
        .onConflictDoUpdate({ target: catalogTable.bundleId, set: recommended })
      await db.insert(versionsTable).values(
        (['alpha', 'charlie'] as const).map((sourceId) => ({
          sourceId,
          bundleId: STORY_APP,
          version: '1.0',
          build: '',
          position: 0,
          kind: 'ipa',
          downloadUrl: hrefs[sourceId] ?? `https://${sourceId}.example/one.ipa`
        }))
      )
    }

    /** Whose copy the card and the story's own page get: a source's by its slug, or the recommended one. */
    const copiesFor = async (store: StoreFilter) => {
      const feature = (await todayOf(store)).feature
      const story = await storyOf('charlie', 'news-charlie', store)

      expect(feature?.item.id).toBe('news-charlie')
      expect(feature?.listing.app.bundleId).toBe(STORY_APP)
      expect(story?.listing?.app.bundleId).toBe(STORY_APP)
      return [feature?.getFrom ?? 'recommended', story?.getFrom ?? 'recommended']
    }

    it('gets the story’s own copy where every store that takes the recommended one takes it too', async () => {
      await withCatalogDb(async (db) => {
        await givenRecommendedElsewhere(db)

        expect(await copiesFor('all')).toEqual(['charlie', 'charlie'])
        expect(await copiesFor('classic')).toEqual(['charlie', 'charlie'])
      })
    })

    it('gets the recommended one for every store where the story’s source is refused by some', async () => {
      await withCatalogDb(async (db) => {
        await givenRecommendedElsewhere(db)
        await givenPalAppIn(db, 'charlie')

        expect(await copiesFor('all')).toEqual(['recommended', 'recommended'])
      })
    })

    it.each(['classic', 'sidestore'] as const)('gets the recommended one for %s, which refuses it', async (store) => {
      await withCatalogDb(async (db) => {
        await givenRecommendedElsewhere(db)
        await givenPalAppIn(db, 'charlie')

        expect(await copiesFor(store)).toEqual(['recommended', 'recommended'])
      })
    })

    it.each(['feather', 'livecontainer'] as const)('keeps the story’s own for %s, which takes it', async (store) => {
      await withCatalogDb(async (db) => {
        await givenRecommendedElsewhere(db)
        await givenPalAppIn(db, 'charlie')

        expect(await copiesFor(store)).toEqual(['charlie', 'charlie'])
      })
    })

    it('asks for the archive too, which Feather takes over https alone', async () => {
      await withCatalogDb(async (db) => {
        await givenRecommendedElsewhere(db, { charlie: 'http://charlie.example/one.ipa' })

        expect(await copiesFor('feather')).toEqual(['recommended', 'recommended'])
        expect(await copiesFor('classic')).toEqual(['charlie', 'charlie'])
      })
    })

    it('leaves it to Get where the story’s own is the recommended one, and only the other source is taken', async () => {
      await withCatalogDb(async (db) => {
        await givenRecommendedElsewhere(db)
        await givenPalAppIn(db, 'charlie')
        await db.update(catalogTable).set({ canonicalSourceId: 'charlie' })

        expect(await copiesFor('all')).toEqual(['recommended', 'recommended'])
        expect(await copiesFor('classic')).toEqual(['recommended', 'recommended'])
        expect(await copiesFor('feather')).toEqual(['charlie', 'charlie'])
      })
    })

    it('has a Get for PAL where a third source’s copy is the one it takes', async () => {
      await withCatalogDb(async (db) => {
        await givenRecommendedElsewhere(db)
        // Charlie's copy is PAL's in a source PAL refuses, and bravo's is in one it takes.
        const listed = await db.select().from(appsTable)
        await db.delete(appsTable)
        await db
          .insert(appsTable)
          .values([
            ...listed
              .filter((entry) => entry.sourceId !== 'bravo')
              .map((entry) => (entry.sourceId === 'charlie' ? { ...entry, kinds: ['pal', 'ipa'] } : entry)),
            { sourceId: 'bravo', bundleId: STORY_APP, name: 'One', kinds: ['pal'], marketplaceId: '1234567890' },
            { sourceId: 'charlie', bundleId: 'com.charlie.plain', name: 'Plain', kinds: ['ipa'] }
          ])
        await db.update(catalogTable).set({ sourceIds: [...SOURCES] })

        expect(await copiesFor('pal')).toEqual(['recommended', 'recommended'])
        expect((await todayOf('pal')).feature?.listing.kinds).toContain('pal')
        expect((await storyOf('charlie', 'news-charlie', 'pal'))?.listing?.kinds).toContain('pal')
      })
    })

    it('keeps the story’s own where the store takes no copy', async () => {
      await withCatalogDb(async (db) => {
        await givenRecommendedElsewhere(db)
        await givenPalAppIn(db, 'charlie')
        await givenPalAppIn(db, 'alpha')

        expect(await copiesFor('classic')).toEqual(['charlie', 'charlie'])
      })
    })
  })

  describe('and a source that the reader’s store refuses', () => {
    const DAYS = Array.from({ length: 10 }, (_, index) => `2026-10-${18 + index}`)

    /** Whose picks and spotlight a store's readers see over ten days. */
    const shownTo = async (store: StoreFilter) => {
      const slugs = new Set<string>()
      for (const day of DAYS) {
        vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
        const front = await todayOf(store)
        for (const slug of [front.picks?.source.slug, front.spotlight?.source.slug]) {
          if (slug !== undefined) {
            slugs.add(slug)
          }
        }
      }
      return [...slugs].toSorted()
    }

    /** An archive of every app, from an address that says whose it is. */
    const givenArchives = async (db: Db, hrefOf = (id: string) => `https://${id}.example/app.ipa`) => {
      const listed = await db.select().from(appsTable)
      await db.insert(versionsTable).values(
        listed.map((entry) => ({
          sourceId: entry.sourceId,
          bundleId: entry.bundleId,
          version: '1.0',
          build: '',
          position: 0,
          kind: 'ipa',
          downloadUrl: hrefOf(entry.sourceId)
        }))
      )
    }

    /** Whose picks Feather's readers see over ten days, with what is on them, and whose spotlight. */
    const featherSees = async () => {
      const picks = new Map<string, readonly string[]>()
      const spotlights = new Set<string | undefined>()
      for (const day of DAYS) {
        vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
        const front = await todayOf('feather')
        if (front.picks !== undefined) {
          picks.set(
            front.picks.source.slug,
            front.picks.listings.map((listing) => listing.app.bundleId)
          )
        }
        spotlights.add(front.spotlight?.source.slug)
      }
      return { picks, spotlights }
    }

    it('keeps its picks for Feather, which signs its apps one by one, and has no Add for it', async () => {
      await withCatalogDb(async (db) => {
        await givenThree(db, INDEXED)
        await givenArchives(db)
        await givenPalAppIn(db, 'bravo')

        const seen = await featherSees()

        expect(seen.picks.get('bravo')).toEqual(['com.bravo.one', 'com.bravo.two', 'com.bravo.three'])
        expect(seen.spotlights).not.toContain('bravo')
        expect((await todayOf('feather')).topSources.map((source) => source.slug)).toEqual(['alpha', 'charlie'])
      })
    })

    it('has no picks for Feather from a source whose files Feather does not take', async () => {
      await withCatalogDb(async (db) => {
        await givenThree(db, INDEXED)
        await givenArchives(db, (id) => `${id === 'bravo' ? 'http' : 'https'}://${id}.example/app.ipa`)

        expect([...(await featherSees()).picks.keys()]).not.toContain('bravo')
      })
    })

    it('leaves an app Feather does not take off the picks, and shows the next', async () => {
      await withCatalogDb(async (db) => {
        await givenThree(db, INDEXED)
        await givenArchives(db)
        await db
          .insert(appsTable)
          .values({ sourceId: 'bravo', bundleId: 'com.bravo.bare', name: 'Bare', kinds: ['ipa'] })
        await db
          .update(sourcesTable)
          .set({ featuredApps: ['com.bravo.bare', 'com.bravo.one', 'com.bravo.two', 'com.bravo.three'] })

        expect((await featherSees()).picks.get('bravo')).toEqual(['com.bravo.one', 'com.bravo.two', 'com.bravo.three'])
      })
    })

    it.each(['classic', 'sidestore'] as const)('is on neither card for %s', async (store) => {
      await withCatalogDb(async (db) => {
        await givenThree(db, INDEXED)
        await givenPalAppIn(db, 'bravo')

        expect(await shownTo(store)).not.toContain('bravo')
        expect((await todayOf(store)).topSources.map((source) => source.slug)).toEqual(['alpha', 'charlie'])
      })
    })

    it.each(['all', 'livecontainer'] as const)('stays where it was for %s, which refuses none', async (store) => {
      await withCatalogDb(async (db) => {
        await givenThree(db, INDEXED)
        await givenPalAppIn(db, 'bravo')

        expect(await shownTo(store)).toContain('bravo')
        expect((await todayOf(store)).topSources.map((source) => source.slug)).toContain('bravo')
      })
    })

    it('is on neither for PAL where it has an app without PAL’s identifier', async () => {
      await withCatalogDb(async (db) => {
        await givenThree(db, INDEXED)
        await db.update(appsTable).set({ kinds: ['pal', 'ipa'] })
        await db.insert(appsTable).values({ sourceId: 'bravo', bundleId: 'com.bravo.plain', name: 'P', kinds: ['ipa'] })

        expect(await shownTo('pal')).toEqual(['alpha', 'charlie'])
      })
    })

    it('leaves both cards and the shelf empty where every source is one', async () => {
      await withCatalogDb(async (db) => {
        await givenThree(db, INDEXED)
        for (const id of SOURCES) {
          await givenPalAppIn(db, id)
        }

        const front = await todayOf('classic')

        expect(front).not.toHaveProperty('picks')
        expect(front).not.toHaveProperty('spotlight')
        expect(front.topSources).toEqual([])
      })
    })

    it('gives its place to another source of the same name', async () => {
      await withCatalogDb(async (db) => {
        await givenThree(db, INDEXED, (index) => ({ name: index < 2 ? 'One name' : 'charlie' }))
        await givenPalAppIn(db, 'alpha')

        expect(await shownTo('classic')).toContain('bravo')
        expect((await todayOf('classic')).topSources.map((source) => source.slug)).toEqual(['bravo', 'charlie'])
      })
    })

    it('is still among the sources of Apps, which offer no Add', async () => {
      await withCatalogDb(async (db) => {
        await givenThree(db, INDEXED)
        await givenPalAppIn(db, 'bravo')

        expect((await topSourcesOf(12, 'classic')).map((source) => source.slug)).toContain('bravo')
      })
    })
  })

  it('holds twelve of what is new, which fills every column of three', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      for (let index = 0; index < 13; index += 1) {
        const id = `more-${index}`
        await db.insert(sourcesTable).values({ id, slug: id, url: `https://${id}.example`, trust: 'community' })
        await db.insert(catalogTable).values({
          bundleId: `com.${id}`,
          canonicalSourceId: id,
          sourceIds: [id],
          sourceCount: 1,
          name: id,
          latestDate: new Date('2026-10-12T00:00:00.000Z')
        })
      }

      expect((await todayOf('all')).newAndUpdated).toHaveLength(12)
    })
  })

  it('picks each card by the day, and never the picks from the spotlight’s source', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      const spotlights = await today.spotlightCandidates(db, {})
      expect(spotlights).toHaveLength(3)
      expect(await today.picksCandidates(db, { now: INDEXED })).toHaveLength(3)
      const slugs = spotlights.map((candidate) => candidate.source.slug)
      // Charlie's story leads the page.
      const others = ['alpha', 'bravo']

      for (const day of ['2026-10-18', '2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22']) {
        vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
        const front = await todayOf('all')

        expect(front.day).toBe(day)
        expect(front.picks?.source.slug).toBe(pickDaily(others, day))
        expect(slugs).toContain(front.spotlight?.source.slug)
        expect([front.picks?.source.slug, front.spotlight?.source.slug].toSorted()).toEqual(others)
      }
    })
  })

  it('changes the spotlight and the picks every day while more than one qualifies', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)

      let yesterday: Awaited<ReturnType<typeof todayOf>> | undefined
      // Two weeks, because a pick by a hash of the day gets through the first five days without a repeat.
      const days = Array.from({ length: 14 }, (_, index) =>
        new Date(Date.UTC(2026, 9, 18 + index)).toISOString().slice(0, 10)
      )
      for (const day of days) {
        vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
        const front = await todayOf('all')

        if (yesterday !== undefined) {
          expect(front.spotlight?.source.slug).not.toBe(yesterday.spotlight?.source.slug)
          expect(front.picks?.source.slug).not.toBe(yesterday.picks?.source.slug)
        }
        yesterday = front
      }
    })
  })

  it.each([0, 1, 2, 3])('never shows one source on both cards, with %i for the spotlight', async (count) => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED, (index) => (index < count ? {} : { headerUrl: null }))

      for (const day of ['2026-10-18', '2026-10-19', '2026-10-20']) {
        vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
        const front = await todayOf('all')

        expect(front.spotlight === undefined).toBe(count === 0)
        expect(front.picks).toBeDefined()
        expect(front.picks?.source.slug).not.toBe(front.spotlight?.source.slug)
      }
    })
  })

  it('gives the one source there is to the spotlight, and leaves out the picks', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED, (index) => (index === 0 ? {} : { blocked: true }))

      const front = await todayOf('all')

      expect(front.spotlight?.source.slug).toBe('alpha')
      expect(front).not.toHaveProperty('picks')
    })
  })

  it('maps the rows to what a page reads, on the day of the last index run', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)

      const front = await todayOf('all')

      expect(front.day).toBe('2026-10-18')
      const slug = front.spotlight?.source.slug
      expect(front.spotlight).toMatchObject({
        headerUrl: `https://cdn.example.invalid/${slug}.png`,
        tint: 'oklch(0.7 0.1 200)'
      })
      expect(front.spotlight?.featured.map((listing) => listing.app.bundleId)).toEqual([
        `com.${slug}.one`,
        `com.${slug}.two`,
        `com.${slug}.three`
      ])
      expect(front.picks?.listings).toHaveLength(3)
      expect(front.feature?.listing.app.bundleId).toBe(`com.${front.feature?.item.sourceSlug}.one`)
      expect(front.newAndUpdated).toHaveLength(3)
      expect(front.popular).toHaveLength(9)
      expect(front.topSources.map((source) => source.slug)).toEqual([...SOURCES])
      expect(front.news.map((item) => item.id)).toEqual(['news-charlie', 'news-bravo', 'news-alpha'])
    })
  })

  it('gives the app card another featured app every day, with a line of its own, and never the feature’s', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      await givenFeatured(db)

      let yesterday: string | undefined
      for (const day of ['2026-10-18', '2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22']) {
        vi.stubEnv('ALTSHELF_NOW', `${day}T09:00:00Z`)
        const front = await todayOf('all')

        expect(front.app?.app.subtitle).toBe('A line of its own')
        expect(front.app?.app.bundleId).not.toBe(front.feature?.listing.app.bundleId)
        expect(front.app?.app.bundleId).not.toBe(yesterday)
        yesterday = front.app?.app.bundleId
      }
    })
  })

  it('takes the app card’s turns among the six newest, so that no app of years ago has one', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      // Eight more, each a day older than the last, from a source that is on no other card.
      await db
        .insert(sourcesTable)
        .values({ id: 'delta', slug: 'delta', url: 'https://delta.example', trust: 'community' })
      await db.insert(catalogTable).values(
        Array.from({ length: 8 }, (_, index) => ({
          bundleId: `com.delta.${index}`,
          canonicalSourceId: 'delta',
          sourceIds: ['delta'],
          sourceCount: 1,
          name: `com.delta.${index}`,
          kinds: ['ipa'],
          labels: [],
          latestDate: new Date(Date.UTC(2026, 9, 9 - index))
        }))
      )
      await givenFeatured(db)
      const shown = new Set<string | undefined>()
      for (let day = 18; day < 31; day += 1) {
        vi.stubEnv('ALTSHELF_NOW', `2026-10-${day}T09:00:00Z`)
        shown.add((await todayOf('all')).app?.app.bundleId)
      }

      // Of the six newest beside the feature's app, Bravo's and Alpha's are on the other cards.
      expect([...shown].toSorted()).toEqual(['com.charlie.three', 'com.charlie.two'])
    })
  })

  it('has no app card where no featured app has a line of its own', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      await givenFeatured(db, null)

      expect(await todayOf('all')).not.toHaveProperty('app')
    })
  })

  it('puts no app on a card that no store installs, because the card would have no Get', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      await givenFeatured(db)
      await db.update(appsTable).set({ kinds: [] })
      await db.update(catalogTable).set({ kinds: [] })

      const front = await todayOf('all')

      for (const card of ['feature', 'app', 'picks', 'spotlight']) {
        expect(front, card).not.toHaveProperty(card)
      }
      expect(front.newAndUpdated).toHaveLength(3)
    })
  })

  it('gives the feature the item’s colour, then its app’s, then its source’s', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      expect((await todayOf('all')).feature?.tint).toBe('oklch(0.7 0.1 200)')

      await db.update(appsTable).set({ tint: 'oklch(0.5 0.1 20)' })
      expect((await todayOf('all')).feature?.tint).toBe('oklch(0.5 0.1 20)')

      await db.update(newsTable).set({ tint: 'oklch(0.4 0.1 90)' })
      expect((await todayOf('all')).feature?.tint).toBe('oklch(0.4 0.1 90)')
    })
  })

  it('says what the spotlight’s source says of itself, its subtitle before its description', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED, () => ({ subtitle: 'Free software', description: 'All of it.' }))
      expect((await todayOf('all')).spotlight?.line).toBe('Free software')

      await db.update(sourcesTable).set({ subtitle: null })
      expect((await todayOf('all')).spotlight?.line).toBe('All of it.')

      await db.update(sourcesTable).set({ description: null })
      expect((await todayOf('all')).spotlight).not.toHaveProperty('line')
    })
  })

  it('keeps a version dated far ahead out of new and updated', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)
      await db.insert(catalogTable).values({
        bundleId: 'com.alpha.typo',
        canonicalSourceId: 'alpha',
        sourceIds: ['alpha'],
        sourceCount: 1,
        name: 'Typo',
        kinds: ['ipa'],
        labels: [],
        latestDate: new Date('2050-01-01T00:00:00.000Z')
      })

      const bundleIds = (await todayOf('all')).newAndUpdated.map((listing) => listing.app.bundleId)

      expect(bundleIds).toHaveLength(3)
      expect(bundleIds).not.toContain('com.alpha.typo')
    })
  })

  it('has no day and none of the three cards before the first index run', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, null)

      const front = await todayOf('all')

      expect(front.day).toBeNull()
      expect(front).not.toHaveProperty('feature')
      expect(front).not.toHaveProperty('spotlight')
      expect(front).not.toHaveProperty('picks')
      expect(front.newAndUpdated).toHaveLength(3)
    })
  })

  it('leaves out a card nothing qualifies for', async () => {
    await withCatalogDb(async (db) => {
      await givenThree(db, INDEXED)

      const front = await todayOf('pal')

      expect(front.day).toBe('2026-10-18')
      expect(front).not.toHaveProperty('feature')
      expect(front).not.toHaveProperty('spotlight')
      expect(front).not.toHaveProperty('picks')
      expect(front.newAndUpdated).toEqual([])
    })
  })
})

describe('the health of the sources', () => {
  const at = (day: number) => new Date(Date.UTC(2026, 11, day, 6))

  interface HealthSeed extends Pick<SourceInsert, 'blocked' | 'error' | 'lastFetchedAt' | 'name' | 'status'> {
    slug: string
  }

  const seedHealth = async (
    db: Parameters<Parameters<typeof withCatalogDb>[0]>[0],
    source: HealthSeed,
    log: readonly (readonly [day: number, status: string])[] = []
  ) => {
    const id = `${source.slug}.example`
    await db.insert(sourcesTable).values({ id, url: `https://${id}/apps.json`, trust: 'community', ...source })
    for (const [day, status] of log) {
      await db.insert(fetchLogTable).values({ sourceId: id, at: at(day), status })
    }
  }

  it('counts the listed sources and the working ones, and lists the rest with the newest failure first', async () => {
    await withCatalogDb(async (db) => {
      const tried = { status: 'error' as const, lastFetchedAt: at(23) }
      await seedHealth(db, { slug: 'fine', status: 'ok', lastFetchedAt: at(23) }, [[23, 'ok']])
      await seedHealth(db, { slug: 'nowhere', ...tried, error: 'http-error: 404 Not Found' }, [[23, 'http-error']])
      await seedHealth(db, { slug: 'long-ago', ...tried, error: 'dns: ENOTFOUND' }, [
        [2, 'ok'],
        [23, 'dns']
      ])
      // Its feed has not changed since the first day, and it answered on the twentieth all the same.
      await seedHealth(db, { slug: 'just-now', name: 'Just Now', ...tried, error: 'timeout: 15000 ms' }, [
        [1, 'ok'],
        [20, 'unchanged'],
        [21, 'timeout'],
        [23, 'timeout']
      ])
      await seedHealth(db, { slug: 'removed', blocked: true, ...tried, error: 'network: fetch failed' })

      const report = await healthOf()

      expect(report).toMatchObject({ checkedAt: at(23).toISOString(), total: 4, working: 1 })
      expect(report.failing.map((entry) => [entry.source.slug, entry.since, entry.reason])).toEqual([
        ['just-now', at(20).toISOString(), 'slow'],
        ['long-ago', at(2).toISOString(), 'gone'],
        ['nowhere', null, 'server']
      ])
      expect(report.failing[0]?.source.name).toBe('Just Now')
      // What the indexer wrote down never leaves the seam.
      expect(JSON.stringify(report)).not.toMatch(/404|ENOTFOUND|15000|apps\.json/)
    })
  })

  it('puts the ones last read on the same day in the order of their addresses, because a day is all a reader is shown', async () => {
    await withCatalogDb(async (db) => {
      const tried = { status: 'error' as const, lastFetchedAt: at(23), error: 'timeout: 15000 ms' }
      await seedHealth(db, { slug: 'beta', ...tried })
      await seedHealth(db, { slug: 'alpha', ...tried })
      await seedHealth(db, { slug: 'older', ...tried }, [[4, 'ok']])
      await db.insert(fetchLogTable).values([
        { sourceId: 'beta.example', at: new Date(Date.UTC(2026, 11, 5, 9)), status: 'ok' },
        { sourceId: 'alpha.example', at: new Date(Date.UTC(2026, 11, 5, 8)), status: 'ok' }
      ])

      expect((await healthOf()).failing.map((entry) => entry.source.slug)).toEqual(['alpha', 'beta', 'older'])
    })
  })

  it('does not say of a source nobody has asked yet that it is not responding', async () => {
    await withCatalogDb(async (db) => {
      await seedHealth(db, { slug: 'new', status: 'never' })

      expect(await healthOf()).toEqual({ checkedAt: null, total: 1, working: 0, failing: [] })
    })
  })
})

describe('what the sitemap reads', () => {
  it('is every app with the date of its newest version, and every source with the date its feed last changed', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, {
        lastChangedAt: new Date('2026-08-20T10:00:00.000Z'),
        lastFetchedAt: new Date('2026-09-03T00:00:00.000Z')
      })
      await seedApp(db)
      await recomputeCatalog(db, [BUNDLE_ID])
      await db.update(catalogTable).set({ latestDate: new Date('2026-09-01T09:30:00.000Z') })

      expect(await appChangesOf({ limit: 10, offset: 0 })).toEqual([{ id: BUNDLE_ID, changed: '2026-09-01' }])
      expect(await appChangesOf({ limit: 10, offset: 1 })).toEqual([])
      expect(await sourceChangesOf()).toEqual([{ id: SLUG, changed: '2026-08-20' }])
    })
  })

  it('dates a source by its newest sign of life, as its own page does', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, {
        lastChangedAt: new Date('2026-08-20T10:00:00.000Z'),
        lastFetchedAt: new Date('2026-12-23T00:00:00.000Z')
      })
      const date = new Date('2026-12-18T17:00:00.000Z')
      await db.insert(newsTable).values({ sourceId: 'stix.example', identifier: 'new', date })

      expect(await sourceChangesOf()).toEqual([{ id: SLUG, changed: '2026-12-18' }])
    })
  })

  it('gives no date to what was never dated, or is dated after the last run, which nobody can vouch for', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { lastFetchedAt: new Date('2026-09-03T00:00:00.000Z') })
      await seedApp(db)
      await recomputeCatalog(db, [BUNDLE_ID])
      await db.update(catalogTable).set({ latestDate: new Date('2027-09-01T00:00:00.000Z') })

      expect(await appChangesOf({ limit: 10, offset: 0 })).toEqual([{ id: BUNDLE_ID }])
      expect(await sourceChangesOf()).toEqual([{ id: SLUG }])
    })
  })

  it('leaves out a source with no apps, whose page has nothing to find, and still knows it when it is shared', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { appCount: 0 })

      expect(await sourceChangesOf()).toEqual([])
      expect(Object.values(await sourceIdsOf())).toEqual([SLUG])
    })
  })

  it('leaves a blocked source out', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { blocked: true })

      expect(await sourceChangesOf()).toEqual([])
      expect(await sourceIdsOf()).toEqual({})
    })
  })
})

describe('what a shared address is looked up in', () => {
  it('is every source’s slug by the identity its feed’s address has', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedSecondSource(db)

      expect(Object.values(await sourceIdsOf()).toSorted()).toEqual([SLUG, SECOND_SLUG].toSorted())
      expect((await sourceIdsOf())[SECOND_ID]).toBe(SECOND_SLUG)
    })
  })
})
