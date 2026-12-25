import { describe, expect, it, vi } from 'vitest'
import { newsOf } from '@/data/db/news'
import { BUNDLE_ID, seedNews, seedSource, SLUG, withCatalogDb } from '../../helpers/catalog-db.ts'

vi.mock('@/data/database', async (importOriginal) => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { ...(await importOriginal<typeof import('@/data/database')>()), handle: () => helpers.currentDb() }
})

describe('newsOf', () => {
  it('reads a row as an item, newest first, with the date left as an instant', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedNews(db, { identifier: 'older', date: new Date('2026-01-01T00:00:00.000Z') })
      await seedNews(db, { identifier: 'newest', date: new Date('2026-09-01T00:00:00.000Z') })

      const items = await newsOf(SLUG)
      expect(items.map((item) => item.id)).toEqual(['newest', 'older'])
      // Words are the page's job: it knows the request locale and this does not.
      expect(items[0]?.date).toBe('2026-09-01T00:00:00.000Z')
      expect(items[0]).not.toHaveProperty('dateLabel')
      expect(items[0]?.bundleId).toBe(BUNDLE_ID)
    })
  })

  it('drops an item an older schema left without a title', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedNews(db, { identifier: 'untitled', title: null })
      await seedNews(db, { identifier: 'fine' })

      // The parser will not keep an item without one, so this row predates it. A headline-shaped blank is worse
      // than one fewer item.
      expect((await newsOf(SLUG)).map((item) => item.id)).toEqual(['fine'])
    })
  })

  it('marks the items of a mature source, whose pictures are blurred', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { feedNsfw: true })
      await seedNews(db, { identifier: 'one' })

      expect((await newsOf(SLUG))[0]?.sensitive).toBe(true)
    })
  })

  it('returns nothing for a blocked source', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db, { blocked: true })
      await seedNews(db, { identifier: 'hidden' })

      expect(await newsOf(SLUG)).toEqual([])
    })
  })
})
