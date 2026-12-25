import { describe, expect, it, vi } from 'vitest'
import { fetchLogTable } from '@altshelf/db/schema/fetch-log'
import { newsTable } from '@altshelf/db/schema/news'
import { sourceOf } from '@/data/db/source'
import { seedSource, SLUG, withCatalogDb } from '../../helpers/catalog-db.ts'

vi.mock('@/data/database', async (importOriginal) => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { ...(await importOriginal<typeof import('@/data/database')>()), handle: () => helpers.currentDb() }
})

describe('sourceOf', () => {
  it('reads a row as what a storefront header needs', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)

      expect(await sourceOf(SLUG)).toEqual({
        slug: SLUG,
        name: 'STiX Apps',
        subtitle: 'Apps by STiX',
        iconUrl: 'https://cdn.example.invalid/icon.png',
        website: 'https://example.invalid',
        tint: 'oklch(0.7 0.1 200)',
        trust: 'developer',
        flags: ['tweaked'],
        health: 'healthy',
        appCount: 1,
        featuredApps: ['com.rileytestut.Delta'],
        feedUrl: `https://stix.example/apps.json`,
        hasPalApp: false,
        hasOtherApp: false,
        sensitive: false,
        isSilent: false
      })
    })
  })

  it('says when it was last read once it no longer can be, and not when it was last asked', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { status: 'error', lastFetchedAt: new Date('2026-09-03T00:00:00.000Z') })
      await db.insert(fetchLogTable).values([
        { sourceId: 'stix.example', at: new Date('2026-09-01T00:00:00.000Z'), status: 'ok' },
        { sourceId: 'stix.example', at: new Date('2026-09-03T00:00:00.000Z'), status: 'dns' }
      ])

      expect((await sourceOf(SLUG))?.lastReachedAt).toBe('2026-09-01T00:00:00.000Z')
    })
  })

  it('says when it last changed as the newest day it shows one', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, {
        lastFetchedAt: new Date('2026-12-23T00:00:00.000Z'),
        lastChangedAt: new Date('2026-09-07T00:00:00.000Z')
      })
      const date = new Date('2026-12-21T00:00:00.000Z')
      await db.insert(newsTable).values({ sourceId: 'stix.example', identifier: 'new', date })

      expect((await sourceOf(SLUG))?.lastChangedAt).toBe(date.toISOString())
    })
  })

  it.each([
    ['failed once after a gap in the runs', 1, '2026-09-07T00:00:00.000Z', false],
    ['failed twice and answered this week', 2, '2026-12-20T00:00:00.000Z', false],
    ['failed twice and has not answered for a week', 2, '2026-09-07T00:00:00.000Z', true]
  ])('says whether it is silent when it %s', async (_case, consecutiveFailures, answered, isSilent) => {
    await withCatalogDb(async (db) => {
      await seedSource(db, {
        status: 'error',
        consecutiveFailures,
        lastFetchedAt: new Date('2026-12-23T00:00:00.000Z')
      })
      await db.insert(fetchLogTable).values({ sourceId: 'stix.example', at: new Date(answered), status: 'ok' })

      expect((await sourceOf(SLUG))?.isSilent).toBe(isSilent)
    })
  })

  it('is sensitive when its own feed says so, or a reviewer does', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { flags: [], feedNsfw: true })
      expect((await sourceOf(SLUG))?.sensitive).toBe(true)
    })

    await withCatalogDb(async (db) => {
      await seedSource(db, { flags: ['nsfw'] })
      expect((await sourceOf(SLUG))?.sensitive).toBe(true)
    })
  })

  it('calls a source nobody has reached degraded rather than unreachable', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { status: 'never' })

      // Nothing is known to be wrong with it. Claiming it is down is a guess about a source that may be fine.
      expect((await sourceOf(SLUG))?.health).toBe('degraded')
    })
  })

  it('calls a source unreachable once it has been failing for a week', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { status: 'error', consecutiveFailures: 40 })

      expect((await sourceOf(SLUG))?.health).toBe('unreachable')
    })
  })

  it('falls back to the slug for a source no run has named', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { name: null })

      expect((await sourceOf(SLUG))?.name).toBe(SLUG)
    })
  })

  it('returns nothing for a blocked source, so a removal request holds', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { blocked: true })

      expect(await sourceOf(SLUG)).toBeNull()
    })
  })

  it('returns nothing for a slug nobody has', async () => {
    await withCatalogDb(async () => {
      expect(await sourceOf('nobody')).toBeNull()
    })
  })
})
