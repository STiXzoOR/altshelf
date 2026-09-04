import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { apps } from '../../src/repository/apps.ts'
import { catalog } from '../../src/repository/catalog.ts'
import { appsTable } from '../../src/schema/apps.ts'
import { catalogTable } from '../../src/schema/catalog.ts'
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

describe('catalog.shelf', () => {
  const given = async (db: TestDatabase) => {
    await givenSource(db, 'official.example', 'official')
    await givenSource(db, 'community.example', 'community')
    await db
      .insert(appsTable)
      .values({ sourceId: 'official.example', bundleId: 'com.old', name: 'Old', category: 'games' })
    await db
      .insert(appsTable)
      .values({ sourceId: 'official.example', bundleId: 'com.new', name: 'New', category: 'games' })
    await db
      .insert(appsTable)
      .values({ sourceId: 'community.example', bundleId: 'com.new', name: 'New', category: 'games' })
    await recomputeCatalog(db, ['com.old', 'com.new'])
    await db
      .update(catalogTable)
      .set({ latestDate: new Date('2026-01-01T00:00:00.000Z') })
      .where(eq(catalogTable.bundleId, 'com.old'))
    await db
      .update(catalogTable)
      .set({ latestDate: new Date('2026-09-01T00:00:00.000Z') })
      .where(eq(catalogTable.bundleId, 'com.new'))
  }

  it('orders "recent" by the latest release date, newest first', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect((await catalog.shelf(db, 'recent', 10)).map((row) => row.bundleId)).toEqual(['com.new', 'com.old'])
    })
  })

  it('orders "popular" by how many sources carry the app, then by trust', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const rows = await catalog.shelf(db, 'popular', 10)

      expect(rows[0]?.bundleId).toBe('com.new')
      expect(rows[0]?.sourceCount).toBeGreaterThanOrEqual(rows[1]?.sourceCount ?? 0)
    })
  })

  it('shows nothing an undated app, rather than putting it at the top of "recent"', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db.update(catalogTable).set({ latestDate: null }).where(eq(catalogTable.bundleId, 'com.new'))

      expect((await catalog.shelf(db, 'recent', 10)).map((row) => row.bundleId)).toEqual(['com.old', 'com.new'])
    })
  })
})

describe('catalog.categories', () => {
  it('counts the apps in each category, most first', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      await db.insert(appsTable).values({ sourceId: 'a.example', bundleId: 'com.g1', name: 'G1', category: 'games' })
      await db.insert(appsTable).values({ sourceId: 'a.example', bundleId: 'com.g2', name: 'G2', category: 'games' })
      await db
        .insert(appsTable)
        .values({ sourceId: 'a.example', bundleId: 'com.u1', name: 'U1', category: 'utilities' })
      await recomputeCatalog(db, ['com.g1', 'com.g2', 'com.u1'])

      expect(await catalog.categories(db)).toEqual([
        { category: 'games', count: 2 },
        { category: 'utilities', count: 1 }
      ])
    })
  })
})

describe('catalog.carriers', () => {
  const given = async (db: TestDatabase) => {
    await givenSource(db, 'official.example', 'official')
    await givenSource(db, 'community.example', 'community')
    await db
      .insert(appsTable)
      .values({ sourceId: 'official.example', bundleId: 'com.delta', name: 'Delta', latestVersion: '1.7' })
    await db
      .insert(appsTable)
      .values({ sourceId: 'community.example', bundleId: 'com.delta', name: 'Delta', latestVersion: '1.6' })
    await recomputeCatalog(db, ['com.delta'])
  }

  it('returns every source carrying a bundle id, canonical first', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const rows = await catalog.carriers(db, 'com.delta')

      expect(rows.map((row) => row.source.slug)).toEqual(['official-example', 'community-example'])
      expect(rows[0]?.canonical).toBe(true)
      expect(rows[0]?.version).toBe('1.7')
    })
  })

  it('excludes a blocked source, because a blocked source is invisible to every read', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db.update(sourcesTable).set({ blocked: true }).where(eq(sourcesTable.id, 'community.example'))

      expect((await catalog.carriers(db, 'com.delta')).map((row) => row.source.slug)).toEqual(['official-example'])
    })
  })

  it('returns nothing for a bundle nobody carries', async () => {
    await withTestDb(async (db) => {
      expect(await catalog.carriers(db, 'com.nothing')).toEqual([])
    })
  })
})
