import { describe, expect, it, vi } from 'vitest'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { explainSearch, seedManyApps, type TestDatabase } from '@altshelf/db/test'
import { searchOf } from '@/data/db/hub'
import { withCatalogDb } from '../../helpers/catalog-db.ts'

vi.mock('next/cache', async () => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { cacheTag: helpers.record, cacheLife: () => {} }
})

vi.mock('@/data/database', async (importOriginal) => {
  const helpers = await import('../../helpers/catalog-db.ts')
  return { ...(await importOriginal<typeof import('@/data/database')>()), handle: () => helpers.currentDb() }
})

/**
 * §16's acceptance is a production p95, which no test can assert.
 *
 * What a test can assert is the thing that breaks it: a query plan that stopped using the index. A sequential scan
 * over the catalogue is fast on a thousand rows and unusable on a hundred thousand, and nothing else in the suite
 * would notice the difference.
 *
 * Two hundred thousand rows rather than twenty: at twenty the planner picks a sequential scan and is right to —
 * the whole table fits in a few hundred pages — so a test asserting the index there would be asserting that
 * Postgres is wrong. Two hundred thousand is where the index wins on its own, which is the property that has to
 * survive.
 */
const HOW_MANY = 200_000

/** The budget §16 sets for production, asserted here against PGlite as a regression guard rather than a measurement. */
const BUDGET_MS = 300

async function seedApps(db: TestDatabase, count: number): Promise<void> {
  await db
    .insert(sourcesTable)
    .values({ id: 'seed.example', slug: 'seed', url: 'https://seed.example', trust: 'community' })
  await seedManyApps(db, count)
}

describe('the search query stays on its indexes', () => {
  it('uses the GIN index for the text match rather than scanning the catalogue', async () => {
    await withCatalogDb(async (db) => {
      await seedApps(db, HOW_MANY)
      const plan = await explainSearch(db, 'delta')

      expect(plan).toMatch(/catalog_search_idx/)
      expect(plan).not.toMatch(/Seq Scan on catalog/)
    })
  })

  it('returns a page of fifty inside the budget on a seeded catalogue', async () => {
    await withCatalogDb(async (db) => {
      await seedApps(db, HOW_MANY)

      const started = performance.now()
      const result = await searchOf({ q: 'delta', limit: 50 })
      const elapsed = performance.now() - started

      // Local PGlite, not production: the number that matters is p95 on Neon, and this catches the regression
      // that would cause it — a plan change, a missing index, an accidental N+1 — rather than the network.
      expect(result.listings.length).toBeGreaterThan(0)
      expect(elapsed).toBeLessThan(BUDGET_MS)
    })
  })
})
