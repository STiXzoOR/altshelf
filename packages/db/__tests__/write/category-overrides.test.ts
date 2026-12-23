import { describe, expect, it } from 'vitest'
import { categoryOverridesTable } from '../../src/schema/category-overrides.ts'
import { withTestDb } from '../../src/test.ts'
import { syncCategoryOverrides } from '../../src/write/category-overrides.ts'

describe('syncCategoryOverrides', () => {
  it('replaces the table whole, and returns the ids whose override was added or removed', async () => {
    await withTestDb(async (db) => {
      await syncCategoryOverrides(db, { 'com.b': 'games', 'com.kept': 'social' })

      const changed = await syncCategoryOverrides(db, { 'com.a': 'utilities', 'com.kept': 'social' })

      expect(changed).toEqual(['com.a', 'com.b'])
      const rows = await db.select().from(categoryOverridesTable).orderBy(categoryOverridesTable.bundleId)
      expect(rows).toEqual([
        { bundleId: 'com.a', category: 'utilities' },
        { bundleId: 'com.kept', category: 'social' }
      ])
    })
  })

  it('returns an id whose category changed', async () => {
    await withTestDb(async (db) => {
      await syncCategoryOverrides(db, { 'com.a': 'games' })
      expect(await syncCategoryOverrides(db, { 'com.a': 'utilities' })).toEqual(['com.a'])
    })
  })

  it('empties the table when the last override is taken away', async () => {
    await withTestDb(async (db) => {
      await syncCategoryOverrides(db, { 'com.a': 'games' })
      expect(await syncCategoryOverrides(db, {})).toEqual(['com.a'])
      expect(await db.select().from(categoryOverridesTable)).toEqual([])
    })
  })
})
