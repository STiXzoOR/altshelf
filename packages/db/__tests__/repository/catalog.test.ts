import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { apps } from '../../src/repository/apps.ts'
import { catalog, type SearchSort } from '../../src/repository/catalog.ts'
import { termsOf } from '../../src/repository/similar.ts'
import { appsTable } from '../../src/schema/apps.ts'
import { type CatalogRow, catalogTable } from '../../src/schema/catalog.ts'
import { fetchLogTable } from '../../src/schema/fetch-log.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { type VersionInsert, versionsTable } from '../../src/schema/versions.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'
import { recomputeCatalog } from '../../src/write/recompute-catalog.ts'

type Trust = 'official' | 'developer' | 'community' | 'unverified'

const givenSource = async (db: TestDatabase, id: string, trust: Trust = 'unverified') =>
  db.insert(sourcesTable).values({ id, slug: id.replaceAll('.', '-'), url: `https://${id}`, trust })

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

describe('apps.bundleIds', () => {
  it('answers every bundle id any source carries, once, for a recompute of the whole catalogue', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      await givenSource(db, 'b.example')
      await givenApp(db, 'a.example', 'com.a', 'Mine')
      await givenApp(db, 'a.example', 'com.shared', 'Shared')
      await givenApp(db, 'b.example', 'com.shared', 'Shared')

      expect((await apps.bundleIds(db)).toSorted()).toEqual(['com.a', 'com.shared'])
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

describe('catalog.shelf for one category', () => {
  // `com.old` is carried by two sources and dated first; `com.new` by one and dated last — so the two orders
  // disagree, and a test can tell which one it got.
  const given = async (db: TestDatabase) => {
    await givenSource(db, 'official.example', 'official')
    await givenSource(db, 'community.example', 'community')
    await db
      .insert(appsTable)
      .values({ sourceId: 'official.example', bundleId: 'com.old', name: 'Old', category: 'games' })
    await db
      .insert(appsTable)
      .values({ sourceId: 'community.example', bundleId: 'com.old', name: 'Old', category: 'games' })
    await db
      .insert(appsTable)
      .values({ sourceId: 'official.example', bundleId: 'com.new', name: 'New', category: 'games' })
    await db
      .insert(appsTable)
      .values({ sourceId: 'official.example', bundleId: 'com.tool', name: 'Tool', category: 'utilities' })
    await recomputeCatalog(db, ['com.old', 'com.new', 'com.tool'])
    await db
      .update(catalogTable)
      .set({ latestDate: new Date('2026-01-01T00:00:00.000Z') })
      .where(eq(catalogTable.bundleId, 'com.old'))
    await db
      .update(catalogTable)
      .set({ latestDate: new Date('2026-09-01T00:00:00.000Z') })
      .where(eq(catalogTable.bundleId, 'com.new'))
  }

  it('orders the category by release date unless asked otherwise, as the home shelves do', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await catalog.shelf(db, { only: 'games' }, 10)).map((row) => row.bundleId)).toEqual([
        'com.new',
        'com.old'
      ])
    })
  })

  it('orders the category by how many sources carry the app when asked for the popular shelf', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await catalog.shelf(db, { only: 'games', by: 'popular' }, 10)).map((row) => row.bundleId)).toEqual([
        'com.old',
        'com.new'
      ])
      expect(await catalog.shelf(db, { only: 'lifestyle', by: 'popular' }, 10)).toEqual([])
    })
  })
})

describe('catalog.featured', () => {
  const given = async (db: TestDatabase) => {
    await givenSource(db, 'official.example', 'official')
    await db.insert(appsTable).values({
      sourceId: 'official.example',
      bundleId: 'com.game',
      name: 'Game',
      category: 'games',
      screenshots: [{ url: 'https://icons.example/game.png' }]
    })
    await db.insert(appsTable).values({
      sourceId: 'official.example',
      bundleId: 'com.tool',
      name: 'Tool',
      category: 'utilities',
      screenshots: [{ url: 'https://icons.example/tool.png' }]
    })
    await db
      .insert(appsTable)
      .values({ sourceId: 'official.example', bundleId: 'com.bare', name: 'Bare', category: 'games' })
    await recomputeCatalog(db, ['com.game', 'com.tool', 'com.bare'])
  }

  it('takes only the apps with a screenshot, and only from the category when one is named', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await catalog.featured(db, 10)).map((row) => row.bundleId)).toEqual(['com.game', 'com.tool'])
      expect((await catalog.featured(db, 10, { only: 'games' })).map((row) => row.bundleId)).toEqual(['com.game'])
      expect(await catalog.featured(db, 10, { only: 'lifestyle' })).toEqual([])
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

  it('leaves out of "recent" a version dated more than a day after the last run, which would lead it until then', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const dated = (bundleId: string, latestDate: Date) =>
        db.update(catalogTable).set({ latestDate }).where(eq(catalogTable.bundleId, bundleId))
      const run = new Date('2026-09-10T00:00:00.000Z')
      const recent = async () => (await catalog.shelf(db, 'recent', 10, undefined, run)).map((row) => row.bundleId)
      const games = async () =>
        (await catalog.shelf(db, { only: 'games' }, 10, undefined, run)).map((row) => row.bundleId)

      await dated('com.new', new Date('2036-01-01T00:00:00.000Z'))
      expect(await recent()).toEqual(['com.old'])
      expect(await games()).toEqual(['com.old'])
      // What the most sources carry is not a question of dates.
      expect(await catalog.shelf(db, 'popular', 10, undefined, run)).toHaveLength(2)

      // A feed that gives a date and no time can be a day ahead of the run.
      await dated('com.new', new Date('2026-09-11T00:00:00.000Z'))
      expect(await recent()).toEqual(['com.new', 'com.old'])

      // An app nobody dated is still in the catalogue, and still last.
      await db.update(catalogTable).set({ latestDate: null }).where(eq(catalogTable.bundleId, 'com.new'))
      expect(await recent()).toEqual(['com.old', 'com.new'])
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

  it('orders the others by the rule that recommends one, so the first that fits is the best that does', async () => {
    await withTestDb(async (db) => {
      const app = { bundleId: 'com.delta', name: 'Delta' }
      const early = new Date('2026-01-01T00:00:00.000Z')
      const late = new Date('2026-06-01T00:00:00.000Z')
      for (const [id, trust, latestDate, kinds] of [
        ['a-unverified.example', 'unverified', late, ['ipa']],
        ['b-old.example', 'community', early, ['ipa']],
        ['c-new.example', 'community', late, ['ipa']],
        ['d-developer.example', 'developer', early, []],
        ['e-official.example', 'official', early, ['pal']],
        ['f-newest.example', 'community', new Date('2026-07-01T00:00:00.000Z'), []]
      ] as const) {
        await givenSource(db, id, trust)
        await db.insert(appsTable).values({ ...app, sourceId: id, latestDate, kinds: [...kinds] })
      }
      await recomputeCatalog(db, ['com.delta'])

      expect((await catalog.carriers(db, 'com.delta')).map((row) => row.source.id)).toEqual([
        'e-official.example',
        'd-developer.example',
        'c-new.example',
        'b-old.example',
        'f-newest.example',
        'a-unverified.example'
      ])
    })
  })

  it('puts a source silent for more than a week after one that answers, by the time of the last run', async () => {
    await withTestDb(async (db) => {
      const run = new Date('2026-12-23T20:45:00.000Z')
      const app = { bundleId: 'com.delta', name: 'Delta', kinds: ['ipa'] }
      for (const [id, reached, latestDate] of [
        ['a-official.example', run, new Date('2026-01-01T00:00:00.000Z')],
        ['b-silent.example', new Date('2026-12-16T20:44:00.000Z'), new Date('2026-06-01T00:00:00.000Z')],
        ['c-answers.example', new Date('2026-12-16T20:46:00.000Z'), new Date('2026-02-01T00:00:00.000Z')]
      ] as const) {
        await givenSource(db, id, id === 'a-official.example' ? 'official' : 'community')
        await db.insert(appsTable).values({ ...app, sourceId: id, latestDate })
        await db.insert(fetchLogTable).values({ sourceId: id, at: reached, status: 'ok' })
      }
      // The week alone tells the two apart: both have failed twice since.
      await db.update(sourcesTable).set({ lastFetchedAt: run, consecutiveFailures: 2 })
      await recomputeCatalog(db, ['com.delta'])

      expect((await catalog.carriers(db, 'com.delta')).map((row) => row.source.id)).toEqual([
        'a-official.example',
        'c-answers.example',
        'b-silent.example'
      ])
    })
  })

  it('puts a copy dated in the future after a real one, as the recommendation does', async () => {
    await withTestDb(async (db) => {
      const app = { bundleId: 'com.delta', name: 'Delta', kinds: ['ipa'] }
      for (const [id, latestDate] of [
        ['a-official.example', '2026-01-01'],
        ['b-ahead.example', '2099-01-01'],
        ['c-real.example', '2026-12-16']
      ] as const) {
        await givenSource(db, id, id === 'a-official.example' ? 'official' : 'community')
        await db.insert(appsTable).values({ ...app, sourceId: id, latestDate: new Date(latestDate) })
      }
      await db.update(sourcesTable).set({ lastFetchedAt: new Date('2026-12-23T20:45:00.000Z') })
      await recomputeCatalog(db, ['com.delta'])

      expect((await catalog.carriers(db, 'com.delta')).map((row) => row.source.id)).toEqual([
        'a-official.example',
        'c-real.example',
        'b-ahead.example'
      ])
    })
  })

  const givenVersion = async (db: TestDatabase, version: Omit<VersionInsert, 'bundleId'>) =>
    db.insert(versionsTable).values({ bundleId: 'com.delta', ...version })

  it('carries the address of each carrier’s newest version', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const official = { sourceId: 'official.example' }
      await givenVersion(db, { ...official, version: '1.6', position: 1, downloadUrl: 'https://cdn.example/1.6.ipa' })
      await givenVersion(db, { ...official, version: '1.7', position: 0, downloadUrl: 'https://cdn.example/1.7.ipa' })

      // The community source lists no version at all, and is still a carrier.
      expect((await catalog.carriers(db, 'com.delta')).map((row) => row.downloadUrl)).toEqual([
        'https://cdn.example/1.7.ipa',
        null
      ])
    })
  })

  it('carries no address when the newest version is a PAL one, which no client takes as a file', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await givenVersion(db, {
        sourceId: 'official.example',
        version: '1.7',
        position: 0,
        downloadUrl: 'https://cdn.example/1.7/manifest.json'
      })

      expect((await catalog.carriers(db, 'com.delta'))[0]?.downloadUrl).toBeNull()
    })
  })

  it('says of each carrier’s source what else is in it, which can keep a store away from the app', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'mixed.example', 'official')
      await givenSource(db, 'plain.example', 'community')
      const app = { bundleId: 'com.example.app', name: 'Example', kinds: ['ipa'] }
      const pal = { bundleId: 'com.example.pal', name: 'Pal', kinds: ['pal'], marketplaceId: '1234567890' }
      await db.insert(appsTable).values([
        { ...app, sourceId: 'mixed.example' },
        { ...pal, sourceId: 'mixed.example' },
        { ...app, sourceId: 'plain.example' }
      ])
      await recomputeCatalog(db, ['com.example.app'])

      const rows = await catalog.carriers(db, 'com.example.app')
      expect(rows.map((row) => [row.source.id, row.hasPalApp, row.hasOtherApp])).toEqual([
        ['mixed.example', true, true],
        ['plain.example', false, true]
      ])
    })
  })

  it('returns each carrier’s kinds and size beside its address', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'official.example', 'official')
      await givenSource(db, 'community.example', 'community')
      const app = { bundleId: 'com.example.app', name: 'Example' }
      await db.insert(appsTable).values({ sourceId: 'official.example', ...app, kinds: ['ipa'], size: 217_000_000 })
      await db.insert(appsTable).values({ sourceId: 'community.example', ...app, kinds: ['pal'] })
      await recomputeCatalog(db, ['com.example.app'])

      const rows = await catalog.carriers(db, 'com.example.app')

      // The catalogue's own row holds the union of these, which no one copy can promise.
      expect(rows.map((row) => row.kinds)).toEqual([['ipa'], ['pal']])
      expect(rows.map((row) => row.size)).toEqual([217_000_000, null])
    })
  })

  it('labels each copy by its own source', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db
        .update(sourcesTable)
        .set({ flags: ['tweaked'] })
        .where(eq(sourcesTable.id, 'community.example'))

      expect((await catalog.carriers(db, 'com.delta')).map((row) => row.labels)).toEqual([[], ['tweaked']])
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

describe('catalog.search filters and ordering', () => {
  const given = async (db: TestDatabase) => {
    await givenSource(db, 'dev.example', 'developer')
    await givenSource(db, 'com.example', 'community')
    await db.insert(appsTable).values({
      sourceId: 'dev.example',
      bundleId: 'com.delta.pal',
      name: 'Delta PAL',
      category: 'games',
      kinds: ['pal']
    })
    await db.insert(appsTable).values({
      sourceId: 'com.example',
      bundleId: 'com.delta.ipa',
      name: 'Delta Classic',
      category: 'games',
      kinds: ['ipa']
    })
    await recomputeCatalog(db, ['com.delta.pal', 'com.delta.ipa'])
  }

  it('filters to the kinds one client can install', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await catalog.search(db, 'delta', { kinds: ['pal'] })).map((row) => row.bundleId)).toEqual([
        'com.delta.pal'
      ])
    })
  })

  it('filters to one source', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await catalog.search(db, 'delta', { sourceId: 'com.example' })).map((row) => row.bundleId)).toEqual([
        'com.delta.ipa'
      ])
    })
  })

  it('filters to a trust level and everything above it', async () => {
    await withTestDb(async (db) => {
      await given(db)

      // `developer` means developer or official, not developer alone: a reader narrowing by trust is asking for a
      // floor rather than for one band.
      expect((await catalog.search(db, 'delta', { maxTrustRank: 1 })).map((row) => row.bundleId)).toEqual([
        'com.delta.pal'
      ])
    })
  })

  it('sorts by name when asked', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await catalog.search(db, 'delta', { sort: 'name' })).map((row) => row.name)).toEqual([
        'Delta Classic',
        'Delta PAL'
      ])
    })
  })

  it('pages with an offset', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const all = await catalog.search(db, 'delta', { sort: 'name' })

      expect((await catalog.search(db, 'delta', { sort: 'name', offset: 1 })).map((row) => row.bundleId)).toEqual([
        all[1]?.bundleId
      ])
    })
  })

  it('filters to a flag', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db
        .update(catalogTable)
        .set({ flags: ['tweaked'] })
        .where(eq(catalogTable.bundleId, 'com.delta.ipa'))

      expect((await catalog.search(db, 'delta', { flags: ['tweaked'] })).map((row) => row.bundleId)).toEqual([
        'com.delta.ipa'
      ])
    })
  })
})

describe('catalog.searchTotal', () => {
  // The page says "42 apps" and shows ten of them. The count is a different query from the page of rows, and it
  // lives beside the search so the two cannot disagree about what matched.
  it('counts every match, not the page', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      await givenApp(db, 'a.example', 'com.delta.one', 'Delta One')
      await givenApp(db, 'a.example', 'com.delta.two', 'Delta Two')
      await recomputeCatalog(db, ['com.delta.one', 'com.delta.two'])

      expect(await catalog.searchTotal(db, 'delta', { limit: 1 })).toBe(2)
    })
  })
})

describe('catalog.searchPage', () => {
  const given = async (db: TestDatabase) => {
    await givenSource(db, 'a.example')
    await givenApp(db, 'a.example', 'com.delta.emulator', 'Delta Emulator')
    await givenApp(db, 'a.example', 'com.notes.app', 'Notes')
    await recomputeCatalog(db, ['com.delta.emulator', 'com.notes.app'])
  }

  it('answers a text match without falling through to the fallback', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const page = await catalog.searchPage(db, 'delta', {})

      expect(page.rows.map((row) => row.bundleId)).toEqual(['com.delta.emulator'])
      expect(page.total).toBe(1)
    })
  })

  it('still finds an app when the query is misspelled', async () => {
    await withTestDb(async (db) => {
      // The whole reason the fallback exists: a visitor who types one wrong letter otherwise gets an empty page,
      // which reads as "this app is not here" rather than "try again".
      await given(db)
      const page = await catalog.searchPage(db, 'delda', {})

      expect(page.rows.map((row) => row.bundleId)).toEqual(['com.delta.emulator'])
      expect(page.total).toBe(1)
    })
  })

  it('answers nothing for a query neither half matches', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect(await catalog.searchPage(db, 'zzzzqqqq', {})).toEqual({ rows: [], total: 0 })
    })
  })

  it('says the match is loose when no name holds what was typed', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await catalog.searchPage(db, 'delda', {})).isLoose).toBe(true)
      // The start of a name is what a reader who is still typing has typed.
      expect((await catalog.searchPage(db, 'delt', {})).isLoose).toBeUndefined()
      expect((await catalog.searchPage(db, 'delta', {})).isLoose).toBeUndefined()
      expect((await catalog.searchPage(db, '', {})).isLoose).toBeUndefined()
    })
  })

  it('answers what the reader can use as loose, where the name they typed is in another store', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      await givenApp(db, 'a.example', 'com.deltas', 'Deltas')
      await givenApp(db, 'a.example', 'com.delting', 'Delting')
      await recomputeCatalog(db, ['com.deltas', 'com.delting'])
      await db
        .update(catalogTable)
        .set({ kinds: ['pal'] })
        .where(eq(catalogTable.bundleId, 'com.deltas'))
      await db
        .update(catalogTable)
        .set({ kinds: ['ipa'] })
        .where(eq(catalogTable.bundleId, 'com.delting'))

      const page = await catalog.searchPage(db, 'eltas', { kinds: ['ipa'] })

      expect(page.rows.map((row) => row.name)).toEqual(['Delting'])
      expect(page.isLoose).toBe(true)
    })
  })

  it('puts the closest of loose matches first, and still pages through them', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'trusted.example', 'official')
      await givenSource(db, 'a.example')
      await givenApp(db, 'trusted.example', 'com.mine', 'Minerals')
      await givenApp(db, 'a.example', 'com.minecraft', 'Minecraft Launcher')
      await recomputeCatalog(db, ['com.mine', 'com.minecraft'])

      const names = async (offset: number) =>
        (await catalog.searchPage(db, 'minecrat', { limit: 1, offset })).rows.map((row) => row.name)

      // By trust the other one leads.
      expect(await names(0)).toEqual(['Minecraft Launcher'])
      expect(await names(1)).toEqual(['Minerals'])
      expect(await names(2)).toEqual([])
    })
  })

  it('breaks the tie before it cuts, so the best of very many is not lost', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      const many = Array.from({ length: 250 }, (_unused, index) => ({
        sourceId: 'a.example',
        bundleId: `com.model${index}`,
        name: `Model ${index}`
      }))
      await db.insert(appsTable).values([...many, { sourceId: 'a.example', bundleId: 'com.z', name: 'Delta' }])
      await recomputeCatalog(db, [...many.map((app) => app.bundleId), 'com.z'])

      const page = await catalog.searchPage(db, 'delda', { limit: 1 })

      expect(page.rows.map((row) => row.name)).toEqual(['Delta'])
    })
  })

  it('scores the first hundred characters of a very long query, and never says a name holds it all', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      const name = `Minecraft ${'launcher and tools for every world '.repeat(3)}`.slice(0, 100)
      await givenApp(db, 'a.example', 'com.minecraft', name)
      await recomputeCatalog(db, ['com.minecraft'])

      const page = await catalog.searchPage(db, name + 'x'.repeat(5000), {})

      expect(page.rows.map((row) => row.bundleId)).toEqual(['com.minecraft'])
      expect(page.isLoose).toBe(true)
    })
  })

  it('breaks a tie by how a name begins, and then by its length', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'trusted.example', 'official')
      await givenSource(db, 'a.example')
      await givenApp(db, 'trusted.example', 'com.model', 'Model Viewer')
      await givenApp(db, 'trusted.example', 'com.rune', 'DeltaRune')
      await givenApp(db, 'a.example', 'com.delta', 'Delta')
      await recomputeCatalog(db, ['com.model', 'com.rune', 'com.delta'])

      const page = await catalog.searchPage(db, 'delda', { limit: 3 })

      expect(page.rows.map((row) => row.name)).toEqual(['Delta', 'DeltaRune', 'Model Viewer'])
    })
  })
})

describe('a word still being typed', () => {
  /** Each half-word has an app that holds it whole somewhere else, which used to be the only one found. */
  async function given(db: TestDatabase) {
    await givenSource(db, 'trusted.example', 'official')
    await givenSource(db, 'a.example')
    const listed = [
      ['trusted.example', 'com.example.tv', 'Slim TV', 'Television for you'],
      ['trusted.example', 'com.example.fleet', 'Fleet', 'A sp camera guide'],
      ['trusted.example', 'com.example.nicetube', 'Nice YouTube', null],
      ['trusted.example', 'com.example.player', 'Player', 'Plays YouTube and Spotify'],
      ['a.example', 'com.google.ios.youtube', 'YouTube', null],
      ['a.example', 'com.spotify.client', 'Spotify', null],
      ['a.example', 'com.example.sidestore', 'SideStore + LiveContainer', null]
    ] as const
    await db
      .insert(appsTable)
      .values(listed.map(([sourceId, bundleId, name, subtitle]) => ({ sourceId, bundleId, name, subtitle })))
    await recomputeCatalog(
      db,
      listed.map((app) => app[1])
    )
  }
  const found = async (db: TestDatabase, query: string) => {
    const page = await catalog.searchPage(db, query, {})
    return { names: page.rows.map((row) => row.name), loose: page.isLoose === true }
  }

  it('finds names that begin with it, then names that hold it, then the lines about them', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect(await found(db, 'you')).toEqual({ names: ['YouTube', 'Nice YouTube', 'Player', 'Slim TV'], loose: false })
      expect(await found(db, 'sp')).toEqual({ names: ['Spotify', 'Fleet', 'Player'], loose: false })
    })
  })

  it('leads with what many sources carry, and a few more than another is not many', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      const carried = { 'com.spoke': 4, 'com.spotify': 32, 'com.youcut': 4, 'com.youtube': 1 }
      await givenApp(db, 'a.example', 'com.spoke', 'Spoke')
      await givenApp(db, 'a.example', 'com.spotify', 'Spotify')
      await givenApp(db, 'a.example', 'com.youcut', 'YouCut Editor')
      await givenApp(db, 'a.example', 'com.youtube', 'YouTube+')
      await recomputeCatalog(db, Object.keys(carried))
      for (const [bundleId, sourceCount] of Object.entries(carried)) {
        await db.update(catalogTable).set({ sourceCount }).where(eq(catalogTable.bundleId, bundleId))
      }

      expect((await found(db, 'sp')).names).toEqual(['Spotify', 'Spoke'])
      expect((await found(db, 'you')).names).toEqual(['YouTube+', 'YouCut Editor'])
    })
  })

  it('takes only the last word for a beginning, in any order of the words', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await found(db, 'livecontainer side')).names).toEqual(['SideStore + LiveContainer'])
      expect((await found(db, 'nice you')).names).toEqual(['Nice YouTube'])
      // "live" is not a word of it, and not the last one typed.
      expect(await catalog.search(db, 'live sidestore', { match: 'text' })).toEqual([])
    })
  })

  it('looks for no beginning in a bundle id, where every "co" is a com', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect(await catalog.search(db, 'co', { match: 'text' })).toEqual([])
      expect((await found(db, 'spotify')).names).toEqual(['Spotify', 'Player'])
    })
  })

  it.each(['C++', 'c#', 'c)'])('takes %s for the one letter in it, because the index has no signs', async (query) => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      await givenApp(db, 'a.example', 'com.clip', 'Clip')
      await givenApp(db, 'a.example', 'com.compiler', 'C++ Compiler')
      await recomputeCatalog(db, ['com.clip', 'com.compiler'])

      expect((await catalog.search(db, query, { match: 'text' })).map((row) => row.name)).toEqual(['C++ Compiler'])
    })
  })

  it('takes one letter for a word and not for a beginning', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await catalog.search(db, 'a', { match: 'text' })).map((row) => row.name)).toEqual(['Fleet'])
    })
  })
})

/** Everything one key can type, and what a paste can bring beside it. */
const CHARACTERS = [
  ...Array.from({ length: 128 }, (_unused, code) => String.fromCharCode(code)),
  '“',
  '”',
  '’',
  '–',
  '\uD800',
  '\uFEFF',
  '\u202E',
  '漫',
  '🎮',
  'é',
  '%00'
]

describe('a pasted article', () => {
  it('is a search of its first words, and not an error', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      await givenApp(db, 'a.example', 'com.delta', 'Delta')
      await recomputeCatalog(db, ['com.delta'])

      expect((await catalog.searchPage(db, 'delta '.repeat(5000), {})).rows.map((row) => row.name)).toEqual(['Delta'])
      expect(await catalog.searchPage(db, 'zzzz '.repeat(5000), {})).toEqual({ rows: [], total: 0 })
      expect(termsOf('word '.repeat(5000))).toHaveLength(32)
    })
  })
})

describe('any character a reader can type', () => {
  // Every character six ways, through both searches: under a second alone, and eight on a busy machine of GitHub's.
  it('is safe in the index and in the typo pass, alone, doubled, and beside a word', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      await givenApp(db, 'a.example', 'com.delta', 'Delta')
      await recomputeCatalog(db, ['com.delta'])

      for (const typed of CHARACTERS) {
        for (const query of [
          typed,
          typed + typed,
          `${typed}delta`,
          `delta${typed}`,
          `delta ${typed}`,
          `${typed} delta`
        ]) {
          const page = await catalog.searchPage(db, query, {})
          await catalog.search(db, query, {})
          expect(page.rows.length, JSON.stringify(query)).toBeLessThanOrEqual(1)
        }
      }
    })
  }, 30_000)

  it.each(['"', '*', '\0', '"" **', ' \0 '])('finds nothing for %j, which holds no word', async (query) => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      await givenApp(db, 'a.example', 'com.star', 'The "Star" *')
      await recomputeCatalog(db, ['com.star'])

      expect(await catalog.searchPage(db, query, {})).toEqual({ rows: [], total: 0 })
      expect(await catalog.search(db, query, {})).toEqual([])
      expect(await catalog.searchTotal(db, query, {})).toBe(0)
    })
  })

  it('finds the app behind a quote that was opened and not closed', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      await givenApp(db, 'a.example', 'com.delta', 'Delta')
      await recomputeCatalog(db, ['com.delta'])

      expect((await catalog.searchPage(db, '"del', {})).rows.map((row) => row.name)).toEqual(['Delta'])
    })
  })
})

describe('catalog.changes', () => {
  it('enumerates the catalogue for the sitemap, a file of it at a time, with each app’s newest date', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example')
      const bundleIds = ['com.one', 'com.three', 'com.two']
      for (const bundleId of bundleIds) {
        await givenApp(db, 'a.example', bundleId, bundleId)
      }
      await recomputeCatalog(db, bundleIds)
      await db.update(catalogTable).set({ latestDate: null })
      await db
        .update(catalogTable)
        .set({ latestDate: new Date('2026-09-01T00:00:00.000Z') })
        .where(eq(catalogTable.bundleId, 'com.two'))

      expect(await catalog.changes(db, { limit: 2, offset: 0 })).toEqual([
        { bundleId: 'com.one', changedAt: null },
        { bundleId: 'com.three', changedAt: null }
      ])
      expect(await catalog.changes(db, { limit: 2, offset: 2 })).toEqual([
        { bundleId: 'com.two', changedAt: new Date('2026-09-01T00:00:00.000Z') }
      ])
    })
  })
})

describe('catalog.featured', () => {
  const SHOT = [{ url: 'https://example.invalid/shot.png', width: 1170, height: 2532, device: 'iphone' }]

  const given = async (db: TestDatabase) => {
    await givenSource(db, 'official.example', 'official')
    await givenSource(db, 'community.example', 'community')
    await givenSource(db, 'blocked.example', 'developer')
    await db.update(sourcesTable).set({ blocked: true }).where(eq(sourcesTable.id, 'blocked.example'))
    await db
      .insert(appsTable)
      .values({ sourceId: 'official.example', bundleId: 'com.shot', name: 'Shot', screenshots: SHOT })
    await db.insert(appsTable).values({ sourceId: 'official.example', bundleId: 'com.bare', name: 'Bare' })
    await db
      .insert(appsTable)
      .values({ sourceId: 'community.example', bundleId: 'com.community', name: 'Community', screenshots: SHOT })
    await db
      .insert(appsTable)
      .values({ sourceId: 'blocked.example', bundleId: 'com.hidden', name: 'Hidden', screenshots: SHOT })
    await recomputeCatalog(db, ['com.shot', 'com.bare', 'com.community', 'com.hidden'])
    await db
      .update(catalogTable)
      .set({ latestDate: new Date('2026-09-01T00:00:00.000Z') })
      .where(eq(catalogTable.bundleId, 'com.community'))
  }

  it('answers only apps whose canonical listing has a screenshot', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const rows = await catalog.featured(db, 10)

      expect(rows.map((row) => row.bundleId)).not.toContain('com.bare')
      expect(rows.map((row) => row.bundleId)).toContain('com.shot')
    })
  })

  it('puts the most trusted first, then the newest', async () => {
    await withTestDb(async (db) => {
      await given(db)
      // The community app is newer, but the official one is more trusted, and trust leads.
      expect((await catalog.featured(db, 10)).map((row) => row.bundleId)).toEqual(['com.shot', 'com.community'])
    })
  })

  it('never features an app only a blocked source carries', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect((await catalog.featured(db, 10)).map((row) => row.bundleId)).not.toContain('com.hidden')
    })
  })

  it('honours the limit', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect(await catalog.featured(db, 1)).toHaveLength(1)
    })
  })

  it('never shows one app twice: a beta gives way to the finished app its source lists under the same name', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'official.example', 'official')
      await givenSource(db, 'community.example', 'community')
      const listed = [
        { sourceId: 'official.example', bundleId: 'com.store', name: 'Store', beta: false },
        { sourceId: 'official.example', bundleId: 'com.store.beta', name: 'Store', beta: true },
        // The same name on another source is another app, and a beta with nothing finished beside it is all there is.
        { sourceId: 'community.example', bundleId: 'com.other.store', name: 'Store', beta: true },
        { sourceId: 'official.example', bundleId: 'com.early', name: 'Early', beta: true }
      ]
      await db.insert(appsTable).values(listed.map((app) => ({ ...app, screenshots: SHOT })))
      await recomputeCatalog(
        db,
        listed.map((app) => app.bundleId)
      )

      expect((await catalog.featured(db, 10)).map((row) => row.bundleId)).toEqual([
        'com.early',
        'com.store',
        'com.other.store'
      ])
    })
  })
})

describe('catalog.shelf for a category', () => {
  it('answers that category alone, newest first', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example', 'developer')
      await db.insert(appsTable).values({ sourceId: 'a.example', bundleId: 'com.g1', name: 'G1', category: 'games' })
      await db.insert(appsTable).values({ sourceId: 'a.example', bundleId: 'com.g2', name: 'G2', category: 'games' })
      await db
        .insert(appsTable)
        .values({ sourceId: 'a.example', bundleId: 'com.u1', name: 'U1', category: 'utilities' })
      await recomputeCatalog(db, ['com.g1', 'com.g2', 'com.u1'])
      await db
        .update(catalogTable)
        .set({ latestDate: new Date('2026-09-01T00:00:00.000Z') })
        .where(eq(catalogTable.bundleId, 'com.g2'))

      expect((await catalog.shelf(db, { only: 'games' }, 10)).map((row) => row.bundleId)).toEqual(['com.g2', 'com.g1'])
    })
  })
})

describe('catalog.searchPage ranking by name', () => {
  it('puts the app named by the words first, then the ones whose name begins with them, above a mere mention (2026-09-07)', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example', 'developer')
      // The edition names the word three times — name, subtitle, bundle id — and the rank by count put it above the
      // app the reader typed the name of, which the App Store never does.
      await db.insert(appsTable).values([
        {
          sourceId: 'a.example',
          bundleId: 'com.b.DeltaPacEdition',
          name: 'Delta iPac Edition',
          subtitle: 'A sneak peek preview of Delta!',
          category: 'games'
        },
        {
          sourceId: 'a.example',
          bundleId: 'com.c.roblox',
          name: 'Roblox - Delta',
          subtitle: 'delta delta',
          category: 'games'
        },
        { sourceId: 'a.example', bundleId: 'com.a.delta', name: 'Delta', category: 'games' }
      ])
      await recomputeCatalog(db, ['com.b.DeltaPacEdition', 'com.c.roblox', 'com.a.delta'])

      const page = await catalog.searchPage(db, 'delta', {})

      expect(page.rows.map((row) => row.name)).toEqual(['Delta', 'Delta iPac Edition', 'Roblox - Delta'])
    })
  })

  it('ignores the case of the words for that', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example', 'developer')
      await db.insert(appsTable).values([
        { sourceId: 'a.example', bundleId: 'com.b.two', name: 'Delta Two', subtitle: 'DELTA delta', category: 'games' },
        { sourceId: 'a.example', bundleId: 'com.a.delta', name: 'DELTA', category: 'games' }
      ])
      await recomputeCatalog(db, ['com.b.two', 'com.a.delta'])

      const page = await catalog.searchPage(db, 'delta', {})

      expect(page.rows.map((row) => row.name)).toEqual(['DELTA', 'Delta Two'])
    })
  })
})

describe('catalog.searchPage with an empty query', () => {
  // §19.7: the Apps tab is never empty. An empty query is the whole catalogue, newest first, under the same filters
  // a search takes, through the same handler — a second endpoint would be a second schema for one list.
  const given = async (db: TestDatabase) => {
    await givenSource(db, 'a.example')
    await db.insert(appsTable).values({ sourceId: 'a.example', bundleId: 'com.old', name: 'Old', category: 'games' })
    await db.insert(appsTable).values({ sourceId: 'a.example', bundleId: 'com.new', name: 'New', category: 'games' })
    await db
      .insert(appsTable)
      .values({ sourceId: 'a.example', bundleId: 'com.tool', name: 'Tool', category: 'utilities' })
    await recomputeCatalog(db, ['com.old', 'com.new', 'com.tool'])
    await db
      .update(catalogTable)
      .set({ latestDate: new Date('2026-01-01T00:00:00.000Z') })
      .where(eq(catalogTable.bundleId, 'com.old'))
    await db
      .update(catalogTable)
      .set({ latestDate: new Date('2026-09-01T00:00:00.000Z') })
      .where(eq(catalogTable.bundleId, 'com.new'))
  }

  it('answers every row, newest first, with the total', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const page = await catalog.searchPage(db, '', { sort: 'recent' })

      expect(page.rows.map((row) => row.bundleId)).toEqual(['com.new', 'com.old', 'com.tool'])
      expect(page.total).toBe(3)
    })
  })

  it('defaults to newest first when no sort is asked for, because relevance means nothing without words', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect((await catalog.searchPage(db, '   ', {})).rows[0]?.bundleId).toBe('com.new')
    })
  })

  it('still honours the filters', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const page = await catalog.searchPage(db, '', { category: 'utilities' })

      expect(page.rows.map((row) => row.bundleId)).toEqual(['com.tool'])
      expect(page.total).toBe(1)
    })
  })

  it('sorts by name when asked', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect((await catalog.searchPage(db, '', { sort: 'name' })).rows.map((row) => row.name)).toEqual([
        'New',
        'Old',
        'Tool'
      ])
    })
  })
})

describe('catalog.stats', () => {
  // The home page's numbers strip (§19.7): how much the catalogue holds and how fresh it is. A blocked source is
  // not listed and does not count; an app counts once however many sources carry it.
  it('counts the sources listed, the apps the catalogue holds, and when a run last read a feed', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'a.example', 'developer')
      await givenSource(db, 'b.example', 'community')
      await givenSource(db, 'blocked.example')
      await db.update(sourcesTable).set({ blocked: true }).where(eq(sourcesTable.id, 'blocked.example'))
      await db
        .update(sourcesTable)
        .set({ status: 'ok', lastFetchedAt: new Date('2026-09-04T10:00:00.000Z') })
        .where(eq(sourcesTable.id, 'a.example'))
      await db
        .update(sourcesTable)
        .set({ status: 'ok', lastFetchedAt: new Date('2026-09-04T12:00:00.000Z') })
        .where(eq(sourcesTable.id, 'b.example'))
      await givenApp(db, 'a.example', 'com.one', 'One')
      await givenApp(db, 'b.example', 'com.one', 'One')
      await givenApp(db, 'b.example', 'com.two', 'Two')
      await recomputeCatalog(db, ['com.one', 'com.two'])

      expect(await catalog.stats(db)).toEqual({
        sources: 2,
        apps: 2,
        lastIndexedAt: new Date('2026-09-04T12:00:00.000Z')
      })
    })
  })

  it('answers null for the date on a deployment nothing has indexed', async () => {
    await withTestDb(async (db) => {
      expect(await catalog.stats(db)).toEqual({ sources: 0, apps: 0, lastIndexedAt: null })
    })
  })
})

describe('the reads under a store’s scope', () => {
  const PAL = { kinds: ['pal'] } as const
  const SHOT = [{ url: 'https://example.invalid/shot.png', width: 1170, height: 2532, device: 'iphone' }]

  const given = async (db: TestDatabase) => {
    await givenSource(db, 'official.example', 'official')
    await db.insert(appsTable).values({
      sourceId: 'official.example',
      bundleId: 'com.market',
      name: 'Market',
      category: 'games',
      kinds: ['pal'],
      screenshots: SHOT
    })
    await db.insert(appsTable).values({
      sourceId: 'official.example',
      bundleId: 'com.archive',
      name: 'Archive',
      category: 'games',
      kinds: ['ipa'],
      screenshots: SHOT
    })
    await db.insert(appsTable).values({
      sourceId: 'official.example',
      bundleId: 'com.both',
      name: 'Both',
      category: 'utilities',
      kinds: ['pal', 'ipa']
    })
    await recomputeCatalog(db, ['com.market', 'com.archive', 'com.both'])
  }

  it('a source’s listings are the ones the store can install', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const ids = (await apps.forSource(db, 'official.example', PAL)).map((row) => row.bundleId)

      expect(ids).toEqual(['com.both', 'com.market'])
    })
  })

  it('a shelf holds only what the store can install, and everything without a scope', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await catalog.shelf(db, 'recent', 10, PAL)).map((row) => row.bundleId).toSorted()).toEqual([
        'com.both',
        'com.market'
      ])
      expect(await catalog.shelf(db, { only: 'games' }, 10, PAL)).toHaveLength(1)
      expect(await catalog.shelf(db, 'recent', 10)).toHaveLength(3)
    })
  })

  it('the featured shelf never features what the store cannot install', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const ids = (await catalog.featured(db, 10, undefined, PAL)).map((row) => row.bundleId)

      expect(ids).toEqual(['com.market'])
    })
  })

  it('the categories count only what the store can install, and drop one with nothing', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect(await catalog.categories(db, { kinds: ['ipa'] })).toEqual([
        { category: 'games', count: 1 },
        { category: 'utilities', count: 1 }
      ])
      expect(await catalog.categories(db, { kinds: ['nonsense'] })).toEqual([])
    })
  })
})

/** Games is a page of its own, and Apps is everything else (redesign spec §5). */
describe('the catalogue on either side of games', () => {
  const SHOT = [{ url: 'https://example.invalid/shot.png', width: 1170, height: 2532, device: 'iphone' }]
  const IDS = ['com.game', 'com.tool', 'com.unfiled']

  const given = async (db: TestDatabase) => {
    await givenSource(db, 'official.example', 'official')
    for (const [bundleId, category] of [
      ['com.game', 'games'],
      ['com.tool', 'utilities'],
      ['com.unfiled', 'utilities']
    ] as const) {
      await db
        .insert(appsTable)
        .values({ sourceId: 'official.example', bundleId, name: bundleId, category, screenshots: SHOT })
    }
    await recomputeCatalog(db, IDS)
    // A snapshot can hold a row no run has decided. It is no game, and SQL's `<>` would lose it.
    await db.update(catalogTable).set({ category: null }).where(eq(catalogTable.bundleId, 'com.unfiled'))
  }

  const idsOf = (rows: readonly CatalogRow[]) => rows.map((row) => row.bundleId).toSorted()

  it("`{ except: 'games' }` leaves games out of the featured shelf, the shelves and the category counts", async () => {
    await withTestDb(async (db) => {
      await given(db)
      const scope = { except: 'games' }

      expect(idsOf(await catalog.featured(db, 10, scope))).toEqual(['com.tool', 'com.unfiled'])
      expect(idsOf(await catalog.shelf(db, scope, 10))).toEqual(['com.tool', 'com.unfiled'])
      expect(idsOf(await catalog.shelf(db, { ...scope, by: 'popular' }, 10))).toEqual(['com.tool', 'com.unfiled'])
      expect(await catalog.categories(db, undefined, scope)).toEqual([{ category: 'utilities', count: 1 }])
    })
  })

  it("`{ only: 'games' }` keeps only games", async () => {
    await withTestDb(async (db) => {
      await given(db)
      const scope = { only: 'games' }

      expect(idsOf(await catalog.featured(db, 10, scope))).toEqual(['com.game'])
      expect(idsOf(await catalog.shelf(db, scope, 10))).toEqual(['com.game'])
      expect(await catalog.categories(db, undefined, scope)).toEqual([{ category: 'games', count: 1 }])
    })
  })
})

describe('what the most sources carry, dated after the last run', () => {
  it('breaks a tie as if it had no date, on the shelf and among the emulators', async () => {
    await withTestDb(async (db) => {
      for (const [bundleId, date] of [
        ['com.a.mistaken', '2036-01-01'],
        ['com.b.new', '2026-09-09']
      ] as const) {
        await db.insert(catalogTable).values({
          bundleId,
          canonicalSourceId: 'a.example',
          name: bundleId,
          category: 'games',
          emulator: true,
          latestDate: new Date(date)
        })
      }
      const run = new Date('2026-09-10')
      const wanted = ['com.b.new', 'com.a.mistaken']

      expect((await catalog.shelf(db, 'popular', 10, undefined, run)).map((row) => row.bundleId)).toEqual(wanted)
      expect((await catalog.emulators(db, 10, undefined, run)).map((row) => row.bundleId)).toEqual(wanted)
    })
  })
})

describe('catalog.emulators', () => {
  it('answers every game the run decided is an emulator, the most carried first, and only what the store installs', async () => {
    await withTestDb(async (db) => {
      const given = (bundleId: string, sourceCount: number, category: string, emulator: boolean, kinds = ['ipa']) =>
        db.insert(catalogTable).values({
          bundleId,
          canonicalSourceId: 'a.example',
          sourceIds: ['a.example'],
          sourceCount,
          name: bundleId,
          category,
          emulator,
          kinds
        })
      await given('com.few', 1, 'games', true)
      await given('com.many', 9, 'games', true)
      await given('com.pal', 2, 'games', true, ['pal'])
      await given('com.port', 20, 'games', false)
      // A reviewer can call anything an emulator, and Games lists only games.
      await given('com.terminal', 20, 'developer', true)

      expect((await catalog.emulators(db, 10)).map((row) => row.bundleId)).toEqual(['com.many', 'com.pal', 'com.few'])
      expect((await catalog.emulators(db, 1)).map((row) => row.bundleId)).toEqual(['com.many'])
      expect((await catalog.emulators(db, 10, { kinds: ['ipa'] })).map((row) => row.bundleId)).toEqual([
        'com.many',
        'com.few'
      ])
    })
  })
})

/** A category is one list, in the order its reader asks for (redesign spec §5). */
describe('a list that leaves a category out', () => {
  it('counts and lists everything else, and an app no run has filed', async () => {
    await withTestDb(async (db) => {
      for (const [bundleId, category] of [
        ['com.game', 'games'],
        ['com.tool', 'utilities'],
        ['com.unfiled', null]
      ] as const) {
        await db.insert(catalogTable).values({ bundleId, canonicalSourceId: 'a.example', name: bundleId, category })
      }
      const page = await catalog.searchPage(db, '', { except: 'games' })

      expect(page.total).toBe(2)
      expect(page.rows.map((row) => row.bundleId)).toEqual(['com.tool', 'com.unfiled'])
    })
  })
})

describe('the order of a list without words', () => {
  const RUN = new Date('2026-09-10T00:00:00.000Z')

  const given = async (db: TestDatabase) => {
    for (const [bundleId, name, sourceCount, minTrustRank, date] of [
      ['com.few', 'Zebra', 1, 0, '2026-09-09'],
      ['com.many', 'apple', 9, 3, '2026-01-01'],
      ['com.trusted', 'Banana', 5, 0, '2026-01-01'],
      ['com.newer', 'cherry', 5, 3, '2026-02-01'],
      ['com.older', 'Date', 5, 3, '2026-01-01']
    ] as const) {
      await db.insert(catalogTable).values({
        bundleId,
        canonicalSourceId: 'a.example',
        sourceIds: ['a.example'],
        sourceCount,
        name,
        category: 'utilities',
        minTrustRank,
        latestDate: new Date(date)
      })
    }
  }

  const namesBy = async (db: TestDatabase, sort: SearchSort) =>
    (await catalog.searchPage(db, '', { category: 'utilities', sort, now: RUN })).rows.map((row) => row.name)

  it('the sort `sources` orders by `source_count` descending, then trust, then newest', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect(await namesBy(db, 'sources')).toEqual(['apple', 'Banana', 'cherry', 'Date', 'Zebra'])
    })
  })

  it('A–Z reads names as a reader does, whatever their capitals', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db.update(catalogTable).set({ name: 'aardvark' }).where(eq(catalogTable.bundleId, 'com.few'))

      expect(await namesBy(db, 'name')).toEqual(['aardvark', 'apple', 'Banana', 'cherry', 'Date'])
    })
  })

  it('A–Z passes over the invisible marks a feed copied in front of a name', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db.update(catalogTable).set({ name: '\u200E\uFEFF Aardvark' }).where(eq(catalogTable.bundleId, 'com.few'))

      expect((await namesBy(db, 'name'))[0]).toContain('Aardvark')
    })
  })

  it('`recent` puts a version dated after the last run with the undated ones, at the end', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const mistaken = new Date('2036-01-01T00:00:00.000Z')
      await db.update(catalogTable).set({ latestDate: mistaken }).where(eq(catalogTable.bundleId, 'com.many'))

      const names = await namesBy(db, 'recent')
      expect(names[0]).toBe('Zebra')
      expect(names.at(-1)).toBe('apple')
      expect(names).toHaveLength(5)
    })
  })
})

/** What may lead a page: the rules of `featured` beyond a screenshot and trust (CONTEXT.md — Featured). */
describe('catalog.featured, and what may not lead', () => {
  const SHOT = [{ url: 'https://example.invalid/shot.png', width: 1170, height: 2532, device: 'iphone' }]
  const PAL = { kinds: ['pal'] }

  type Given = Partial<typeof catalogTable.$inferInsert> & Pick<typeof catalogTable.$inferInsert, 'bundleId'>

  const givenRow = async (db: TestDatabase, row: Given) =>
    db.insert(catalogTable).values({
      canonicalSourceId: 'store.example',
      sourceIds: ['store.example'],
      sourceCount: 1,
      name: row.bundleId,
      category: 'games',
      screenshots: SHOT,
      kinds: ['ipa'],
      labels: [],
      ...row
    })

  const givenPair = async (db: TestDatabase, finished: Partial<Given>) => {
    await givenSource(db, 'store.example', 'official')
    await db.insert(appsTable).values([
      { sourceId: 'store.example', bundleId: 'com.delta', name: 'Delta', beta: false },
      { sourceId: 'store.example', bundleId: 'com.delta.beta', name: 'Delta', beta: true }
    ])
    await givenRow(db, { bundleId: 'com.delta', name: 'Delta', ...finished })
    await givenRow(db, { bundleId: 'com.delta.beta', name: 'Delta', kinds: ['ipa', 'pal'] })
  }

  const leading = async (db: TestDatabase, scope?: typeof PAL) =>
    (await catalog.featured(db, 10, undefined, scope)).map((row) => row.bundleId)

  it('keeps the beta where the reader’s store cannot install the finished app', async () => {
    await withTestDb(async (db) => {
      await givenPair(db, {})

      expect(await leading(db)).toEqual(['com.delta'])
      expect(await leading(db, PAL)).toEqual(['com.delta.beta'])
    })
  })

  it('leaves out every app a label warns about, and takes the joined flags for a row no run has labelled', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'store.example', 'official')
      await givenRow(db, { bundleId: 'com.a.mature', labels: ['mature'] })
      await givenRow(db, { bundleId: 'com.b.tweaked', labels: ['tweaked', 'beta'] })
      await givenRow(db, { bundleId: 'com.c.jailbreak', labels: ['jailbreak'] })
      await givenRow(db, { bundleId: 'com.d.beta', labels: ['beta', 'patreon', 'pal-only'] })
      // Another source's copy is tweaked, and the recommended one is not.
      await givenRow(db, { bundleId: 'com.e.clean', labels: [], flags: ['tweaked'] })
      await givenRow(db, { bundleId: 'com.f.unread', labels: null, flags: ['tweaked'] })
      await givenRow(db, { bundleId: 'com.g.unread', labels: null, flags: [] })

      expect(await leading(db)).toEqual(['com.d.beta', 'com.e.clean', 'com.g.unread'])
    })
  })

  it('keeps the beta where a label warns about the finished app', async () => {
    await withTestDb(async (db) => {
      await givenPair(db, { labels: ['tweaked'] })

      expect(await leading(db)).toEqual(['com.delta.beta'])
    })
  })

  it('keeps the beta where the finished app has no screenshot to lead with', async () => {
    await withTestDb(async (db) => {
      await givenPair(db, { screenshots: null })

      expect(await leading(db)).toEqual(['com.delta.beta'])
    })
  })

  it('puts an app dated after the last run behind what is dated, because the date is a mistake', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, 'store.example', 'official')
      await givenRow(db, { bundleId: 'com.mistaken', latestDate: new Date('2036-01-01') })
      await givenRow(db, { bundleId: 'com.new', latestDate: new Date('2026-09-09') })

      const rows = await catalog.featured(db, 10, undefined, undefined, new Date('2026-09-10'))
      expect(rows.map((row) => row.bundleId)).toEqual(['com.new', 'com.mistaken'])
    })
  })
})
