import { describe, expect, it, vi } from 'vitest'
import { catalogTable } from '@altshelf/db/schema/catalog'
import { appOf, listingsOf, versionsOf } from '@/data/db/app'
import {
  BUNDLE_ID,
  seedApp,
  seedDecided,
  seedSource,
  seedVersion,
  SLUG,
  withCatalogDb
} from '../../helpers/catalog-db.ts'

vi.mock('@/data/database', async (importOriginal) => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { ...(await importOriginal<typeof import('@/data/database')>()), handle: () => helpers.currentDb() }
})

describe('listingsOf', () => {
  it('reads a row as a listing, keeping only the kinds a client can install', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)

      const [listing] = await listingsOf(SLUG, 'all')
      expect(listing?.app.name).toBe('Delta')
      expect(listing?.app.bundleId).toBe(BUNDLE_ID)
      // The column is `text[]`, so it can hold whatever a past schema wrote. `pal` and `ipa` are the whole set.
      expect(listing?.kinds).toEqual(['ipa'])
    })
  })

  it('carries no column a component has no business seeing', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)

      const [listing] = await listingsOf(SLUG, 'all')
      // `beta` and `tint` joined in milestone 4b: a row says which build it is, and a hero paints the colour.
      expect(Object.keys(listing?.app ?? {}).toSorted()).toEqual([
        'beta',
        'bundleId',
        'category',
        'developer',
        'iconBlur',
        'iconUrl',
        'labels',
        'name',
        'screenshots',
        'subtitle',
        'tint'
      ])
    })
  })

  it('shows the category the hub decided, not the one the feed declared', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db, { category: 'other' })
      await seedDecided(db, 'photo-video')

      expect((await listingsOf(SLUG, 'all'))[0]?.app.category).toBe('photo-video')
    })
  })

  it('shows the feed’s word for an app no run has decided about', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db, { category: 'games' })

      expect((await listingsOf(SLUG, 'all'))[0]?.app.category).toBe('games')
    })
  })

  it('blurs what a feed that calls itself nsfw carries, and nothing that is only tweaked', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { feedNsfw: true })
      await seedApp(db)

      const app = (await listingsOf(SLUG, 'all'))[0]?.app
      expect(app?.labels).toEqual(['mature', 'tweaked'])
      expect(app?.sensitive).toBe(true)
    })

    await withCatalogDb(async (db) => {
      await seedSource(db, { flags: ['tweaked'] })
      await seedApp(db)

      const app = (await listingsOf(SLUG, 'all'))[0]?.app
      expect(app?.labels).toEqual(['tweaked'])
      expect(app?.sensitive).toBeUndefined()
    })
  })

  it('returns nothing for a blocked source', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { blocked: true })
      await seedApp(db)

      expect(await listingsOf(SLUG, 'all')).toEqual([])
    })
  })
})

describe('appOf', () => {
  it('reads the app with its latest version and its declared permissions', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await seedVersion(db, { version: '1.6', position: 1 })
      await seedVersion(db, { version: '1.7', position: 0 })

      const detail = await appOf(SLUG, BUNDLE_ID)
      expect(detail?.latest?.version).toBe('1.7')
      expect(detail?.description).toBe('An all-in-one emulator.')
      expect(detail?.privacy).toEqual({ NSCameraUsageDescription: 'To scan.' })
      expect(detail?.screenshots).toHaveLength(1)
    })
  })

  it('shows the category the hub decided, not the one the feed declared', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db, { category: 'other' })
      await seedDecided(db, 'photo-video')

      expect((await appOf(SLUG, BUNDLE_ID))?.listing.app.category).toBe('photo-video')
    })
  })

  it('knows an emulator, as the hub does', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await seedDecided(db, 'games')
      expect((await appOf(SLUG, BUNDLE_ID))?.isEmulator).toBe(false)

      await db.update(catalogTable).set({ emulator: true })
      expect((await appOf(SLUG, BUNDLE_ID))?.isEmulator).toBe(true)
    })
  })

  it('labels and blurs the app on its own page as its source’s list does', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { flags: ['nsfw'] })
      await seedApp(db)

      expect((await appOf(SLUG, BUNDLE_ID))?.listing.app).toMatchObject({ labels: ['mature'], sensitive: true })
    })
  })

  it('carries the archive’s address on a version, and none for a PAL version', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      // A third-party feed declares no kind, so the address alone says what the version is.
      await seedVersion(db, {
        version: '1.7',
        position: 0,
        kind: null,
        downloadUrl: 'https://cdn.example.invalid/1.7.ipa'
      })
      await seedVersion(db, {
        version: '1.6',
        position: 1,
        kind: null,
        downloadUrl: 'https://cdn.example.invalid/1.6/manifest.json'
      })

      expect((await versionsOf(SLUG, BUNDLE_ID)).map((version) => version.downloadUrl)).toEqual([
        'https://cdn.example.invalid/1.7.ipa',
        undefined
      ])
    })
  })

  it('has no latest version when the feed listed none', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)

      expect(await appOf(SLUG, BUNDLE_ID)).toMatchObject({ beta: false })
      expect((await appOf(SLUG, BUNDLE_ID))?.latest).toBeUndefined()
    })
  })

  it('returns nothing for an app this source does not carry, so the route can render a 404', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)

      expect(await appOf(SLUG, 'com.example.absent')).toBeNull()
    })
  })
})

describe('versionsOf', () => {
  it('returns the feed order, latest first', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db)
      await seedVersion(db, { version: '1.9', position: 1 })
      await seedVersion(db, { version: '1.10', position: 0 })

      expect((await versionsOf(SLUG, BUNDLE_ID)).map((entry) => entry.version)).toEqual(['1.10', '1.9'])
    })
  })

  it('leaves an empty build off rather than passing the storage detail on', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedVersion(db, { version: '1.0', position: 0 })

      // The column defaults to '' because a null cannot be part of a primary key. That is not a build number.
      expect((await versionsOf(SLUG, BUNDLE_ID))[0]).not.toHaveProperty('build')
    })
  })

  it('drops a kind the schema no longer recognises', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedVersion(db, { version: '1.0', position: 0, kind: 'adp' })

      expect((await versionsOf(SLUG, BUNDLE_ID))[0]).not.toHaveProperty('kind')
    })
  })
})

describe('listingsOf under a reader’s store (ADR 0043)', () => {
  it('reads only the listings the store can install', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedApp(db, { kinds: ['ipa'] })
      await seedApp(db, { bundleId: 'com.example.market', name: 'Market', kinds: ['pal'] })

      expect((await listingsOf(SLUG, 'pal')).map((listing) => listing.app.name)).toEqual(['Market'])
      expect((await listingsOf(SLUG, 'all')).map((listing) => listing.app.name)).toEqual(['Delta', 'Market'])
    })
  })
})
