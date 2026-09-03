import { describe, expect, it } from 'vitest'
import { apps } from '../../src/repository/apps.ts'
import { catalog } from '../../src/repository/catalog.ts'
import { appsTable } from '../../src/schema/apps.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'
import { recomputeCatalog } from '../../src/write/recompute-catalog.ts'

type Trust = 'official' | 'developer' | 'community' | 'unverified'

const givenSource = async (db: TestDatabase, id: string, trust: Trust = 'unverified') =>
  db.insert(sourcesTable).values({ id, slug: id.replace(/\./g, '-'), url: `https://${id}`, trust })

const givenApp = async (db: TestDatabase, sourceId: string, bundleId: string, name: string, developer?: string) =>
  db.insert(appsTable).values({ sourceId, bundleId, name, developer: developer ?? null, category: 'utilities' })

describe('apps.forSource', () => {
  it('returns only that source’s apps', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      await givenSource(db, 'b.example')
      await givenApp(db, 'a.example', 'com.a', 'Mine')
      await givenApp(db, 'b.example', 'com.b', 'Theirs')

      expect((await apps.forSource(db, 'a.example')).map((row) => row.bundleId)).toEqual(['com.a'])
    })
  })
})

describe('catalog.byBundleId', () => {
  it('returns the collapsed listing', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      await givenApp(db, 'a.example', 'com.a', 'Alpha')
      await recomputeCatalog(db, ['com.a'])

      expect((await catalog.byBundleId(db, 'com.a'))?.name).toBe('Alpha')
    })
  })

  it('returns nothing for a bundle nobody carries', async () => {
    await withTestDb(async (db) => {
      expect(await catalog.byBundleId(db, 'com.nothing')).toBeUndefined()
    })
  })
})

describe('catalog.search', () => {
  const given = async (db: TestDatabase) => {
    await givenSource(db, 'dev.example', 'developer')
    await givenSource(db, 'com.example', 'community')
    await givenApp(db, 'dev.example', 'com.utm.app', 'UTM Virtual Machines', 'Turing Software')
    await givenApp(db, 'com.example', 'com.delta.emulator', 'Delta Emulator', 'Riley Testut')
    await givenApp(db, 'com.example', 'com.notes.app', 'Notes', 'Someone')
    await recomputeCatalog(db, ['com.utm.app', 'com.delta.emulator', 'com.notes.app'])
  }

  it('finds an app by a word in its name', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect((await catalog.search(db, 'delta', {})).map((row) => row.bundleId)).toEqual(['com.delta.emulator'])
    })
  })

  it('finds an app by its bundle id', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect((await catalog.search(db, 'com.utm.app', {})).map((row) => row.bundleId)).toContain('com.utm.app')
    })
  })

  // The trigram half of spec §6's search. Without it a visitor who types one wrong letter gets nothing at all,
  // which reads as "this app is not here" rather than "try again".
  it('still finds an app when the query is misspelled', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect((await catalog.search(db, 'delda', {})).map((row) => row.bundleId)).toContain('com.delta.emulator')
    })
  })

  it('returns nothing for a query that matches nothing, rather than everything', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect(await catalog.search(db, 'zzzzqqqq', {})).toEqual([])
    })
  })

  it('filters by category', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect(await catalog.search(db, 'delta', { category: 'games' })).toEqual([])
      expect(await catalog.search(db, 'delta', { category: 'utilities' })).toHaveLength(1)
    })
  })

  it('honours a limit, because a search page shows a page', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect((await catalog.search(db, 'a', { limit: 1 })).length).toBeLessThanOrEqual(1)
    })
  })
})
