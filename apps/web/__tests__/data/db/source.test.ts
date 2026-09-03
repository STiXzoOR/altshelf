import { describe, expect, it, vi } from 'vitest'
import { sourceOf } from '@/data/db/source'
import { seedSource, SLUG, tagsUsedBy, withCatalogDb } from '../../helpers/catalog-db.ts'

vi.mock('next/cache', async () => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { cacheTag: helpers.record, cacheLife: () => {} }
})

vi.mock('@/data/database', async (importOriginal) => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { ...(await importOriginal<typeof import('@/data/database')>()), handle: () => helpers.currentDb() }
})

describe('sourceOf', () => {
  it('is tagged for the source it read', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)

      // The indexer calls `revalidateTag('source:<slug>')` for every source it changed. A tag that does not match
      // is invisible: the source updates, the page keeps serving what it had, and nothing fails.
      expect(await tagsUsedBy(() => sourceOf(SLUG))).toEqual([`source:${SLUG}`])
    })
  })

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
        feedUrl: `https://stix.example/apps.json`
      })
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
