import { describe, expect, it, vi } from 'vitest'
import type { Label } from '@altshelf/constants/labels'
import { catalogTable } from '@altshelf/db/schema/catalog'
import type { TestDatabase } from '@altshelf/db/test'
import { shownAppsOf, shownSourcesOf } from '@/data/db/share'
import { BUNDLE_ID, seedApp, seedSource, SLUG, withCatalogDb } from '../../helpers/catalog-db.ts'

vi.mock('@/data/database', async (importOriginal) => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { ...(await importOriginal<typeof import('@/data/database')>()), handle: () => helpers.currentDb() }
})

/** The app's row, as an index run writes it. */
async function seedRow(db: TestDatabase, labels: Label[] = []): Promise<void> {
  await seedApp(db)
  await db.insert(catalogTable).values({
    bundleId: BUNDLE_ID,
    canonicalSourceId: 'stix.example',
    sourceIds: ['stix.example'],
    sourceCount: 1,
    name: 'Delta',
    labels
  })
}

/** A feed an earlier release read: a run has changed it, and an upgrade has since forgotten its hash. */
const UNREAD = { lastChangedAt: new Date('2026-09-01T00:00:00.000Z') }

/**
 * Whose artwork a share card may show. A card is seen by people who never chose to open AltShelf, and nothing on it can
 * be blurred until they do, so what is mature or may be is left out.
 */
describe('the sources whose artwork a share card may show', () => {
  const shown = async () => [...(await shownSourcesOf([SLUG, 'nobody']))]

  it('are the ones that are there', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      expect(await shown()).toEqual([SLUG])
    })
  })

  it.each([
    ['a reviewer flagged it', { flags: ['nsfw' as const] }],
    ['its own feed says so', { flags: [], feedNsfw: true }],
    ['its feed has not been read since an upgrade, so nobody knows', UNREAD],
    ['it asked to be removed', { blocked: true }]
  ])('are not a source where %s', async (_reason, source) => {
    await withCatalogDb(async (db) => {
      await seedSource(db, source)
      expect(await shown()).toEqual([])
    })
  })
})

describe('the apps whose artwork a share card may show', () => {
  const shown = async () => [...(await shownAppsOf([BUNDLE_ID, 'com.example.nobody']))]

  it('are the ones the catalogue has', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedRow(db)
      expect(await shown()).toEqual([BUNDLE_ID])
    })
  })

  it('are not one labelled mature', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedRow(db, ['mature'])
      expect(await shown()).toEqual([])
    })
  })

  it('may be one labelled anything else, because no other label blurs', async () => {
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await seedRow(db, ['tweaked', 'jailbreak', 'beta'])
      expect(await shown()).toEqual([BUNDLE_ID])
    })
  })

  it.each([
    ['is mature', { flags: ['nsfw' as const] }],
    ['has not been read since an upgrade', UNREAD]
  ])('are not one whose recommended source %s', async (_reason, source) => {
    await withCatalogDb(async (db) => {
      await seedSource(db, source)
      await seedRow(db)
      expect(await shown()).toEqual([])
    })
  })
})
