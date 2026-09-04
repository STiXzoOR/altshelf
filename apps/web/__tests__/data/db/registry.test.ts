import { describe, expect, it, vi } from 'vitest'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { registryIndexOf } from '@/data/db/registry'
import { seedSource, withCatalogDb } from '../../helpers/catalog-db.ts'

vi.mock('@/data/database', async (importOriginal) => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { ...(await importOriginal<typeof import('@/data/database')>()), handle: () => helpers.currentDb() }
})

describe('registryIndexOf', () => {
  it('lists every source the registry holds, blocked ones included, by slug and id', async () => {
    // The submit action refuses a URL the registry already carries. A blocked source is still carried — blocking
    // is how a source is removed while keeping the record — so it has to be visible here even though no page
    // shows it; otherwise a removed source could be resubmitted and re-proposed the same afternoon.
    await withCatalogDb(async (db) => {
      await seedSource(db)
      await db.insert(sourcesTable).values({
        id: 'gone.example/source.json',
        slug: 'gone',
        url: 'https://gone.example/source.json',
        trust: 'unverified',
        blocked: true
      })

      expect(await registryIndexOf()).toEqual([
        { slug: 'gone', id: 'gone.example/source.json', blocked: true },
        { slug: 'stix', id: expect.any(String), blocked: false }
      ])
    })
  })
})
