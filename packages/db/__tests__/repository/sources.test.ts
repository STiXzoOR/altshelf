import { eq, inArray } from 'drizzle-orm'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it, vi } from 'vitest'
import { sources } from '../../src/repository/sources.ts'
import { appsTable } from '../../src/schema/apps.ts'
import { fetchLogTable } from '../../src/schema/fetch-log.ts'
import { newsTable } from '../../src/schema/news.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'

interface SeedOptions {
  id: string
  slug?: string
  name?: string
  subtitle?: string
  appCount?: number
  blocked?: boolean
  nextFetchAt?: Date | null
  trust?: 'official' | 'developer' | 'community' | 'unverified'
}

const seed = async (db: TestDatabase, options: SeedOptions) =>
  db.insert(sourcesTable).values({
    id: options.id,
    slug: options.slug ?? options.id.replaceAll(/[^a-z0-9]+/g, '-'),
    url: `https://${options.id}`,
    name: options.name ?? null,
    subtitle: options.subtitle ?? null,
    appCount: options.appCount ?? 0,
    trust: options.trust ?? 'unverified',
    blocked: options.blocked ?? false,
    nextFetchAt: options.nextFetchAt ?? null
  })

describe('sources.bySlug', () => {
  it('returns the source', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'a.example', slug: 'alpha' })
      expect((await sources.bySlug(db, 'alpha'))?.id).toBe('a.example')
    })
  })

  // The blocked rule belongs here rather than in a page. Every caller needs it, and the one that forgets is a
  // disclosure bug: `blocked` is how a source that asked to be removed is removed.
  it('returns nothing for a blocked source, so a blocked entry cannot be reached by URL', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'b.example', slug: 'beta', blocked: true })
      expect(await sources.bySlug(db, 'beta')).toBeUndefined()
    })
  })

  it('says whether it holds a PAL app and whether it holds any other, which decide who refuses it', async () => {
    await withTestDb(async (db) => {
      const delta = { bundleId: 'com.delta', name: 'Delta' }
      const clip = { bundleId: 'com.clip', name: 'Clip', marketplaceId: '1234567890' }
      const contents = async (slug: string, apps: readonly (typeof delta | typeof clip)[]) => {
        const id = `${slug}.example`
        await seed(db, { id, slug })
        for (const app of apps) {
          await db.insert(appsTable).values({ ...app, sourceId: id })
        }
        const row = await sources.bySlug(db, slug)
        return [row?.hasPalApp, row?.hasOtherApp]
      }

      expect(await contents('pal', [clip])).toEqual([true, false])
      expect(await contents('ipa', [delta])).toEqual([false, true])
      expect(await contents('both', [delta, clip])).toEqual([true, true])
      expect(await contents('empty', [])).toEqual([false, false])
    })
  })

  it('takes an app that installs as PAL for a PAL app where its identifier was never stored', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'old.example', slug: 'old' })
      const old = { sourceId: 'old.example', name: 'Old', marketplaceId: null }
      await db.insert(appsTable).values({ ...old, bundleId: 'com.clip', kinds: ['pal'] })
      expect(await sources.bySlug(db, 'old')).toMatchObject({ hasPalApp: true, hasOtherApp: false })

      await db.insert(appsTable).values({ ...old, bundleId: 'com.delta', kinds: ['ipa'] })
      expect(await sources.bySlug(db, 'old')).toMatchObject({ hasPalApp: true, hasOtherApp: true })
    })
  })

  describe('when it last showed a sign of life', () => {
    const day = (date: string) => new Date(`${date}T00:00:00.000Z`)
    const read = (db: TestDatabase, values: Partial<typeof sourcesTable.$inferInsert>) =>
      db.update(sourcesTable).set(values).where(eq(sourcesTable.id, 'a.example'))
    const changed = async (db: TestDatabase) => (await sources.bySlug(db, 'alpha'))?.changedAt
    const app = (latestDate: Date) => ({ sourceId: 'a.example', bundleId: 'com.delta', name: 'Delta', latestDate })
    const story = (identifier: string, date: Date) => ({ sourceId: 'a.example', identifier, date })

    it('is the newest of its change, its newest version and its newest story', async () => {
      await withTestDb(async (db) => {
        await seed(db, { id: 'a.example', slug: 'alpha' })
        expect(await changed(db)).toBeNull()

        await read(db, { status: 'ok', lastFetchedAt: day('2026-12-23'), lastChangedAt: day('2026-09-07') })
        expect(await changed(db)).toEqual(day('2026-09-07'))

        await db.insert(appsTable).values(app(day('2026-12-10')))
        expect(await changed(db)).toEqual(day('2026-12-10'))

        await db.insert(newsTable).values(story('new', day('2026-12-21')))
        expect(await changed(db)).toEqual(day('2026-12-21'))
      })
    })

    it('passes over a date that is later than it was read, and keeps the newest that is not', async () => {
      await withTestDb(async (db) => {
        await seed(db, { id: 'a.example', slug: 'alpha' })
        await read(db, { status: 'ok', lastFetchedAt: day('2026-12-23'), lastChangedAt: day('2026-09-07') })
        await db.insert(newsTable).values([story('far', day('2050-01-01')), story('real', day('2026-12-21'))])

        expect(await changed(db)).toEqual(day('2026-12-21'))
      })
    })

    it('counts from the last answer of a source that no longer gives one, not from the last try', async () => {
      await withTestDb(async (db) => {
        await seed(db, { id: 'a.example', slug: 'alpha' })
        await read(db, { status: 'error', lastFetchedAt: day('2026-12-23'), lastChangedAt: day('2026-09-07') })
        await db.insert(fetchLogTable).values([
          { sourceId: 'a.example', at: day('2026-10-01'), status: 'ok' },
          { sourceId: 'a.example', at: day('2026-12-23'), status: 'dns' }
        ])
        await db.insert(newsTable).values(story('planned', day('2026-11-15')))

        expect(await changed(db)).toEqual(day('2026-09-07'))
      })
    })
  })

  it('returns nothing for a slug nobody has', async () => {
    await withTestDb(async (db) => {
      expect(await sources.bySlug(db, 'nothing-here')).toBeUndefined()
    })
  })
})

describe('sources.all', () => {
  it('omits blocked sources', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'a.example', slug: 'alpha' })
      await seed(db, { id: 'b.example', slug: 'beta', blocked: true })
      expect((await sources.all(db)).map((row) => row.slug)).toEqual(['alpha'])
    })
  })
})

describe('sources.due', () => {
  const at = (iso: string) => new Date(iso)

  it('returns the most overdue first, so a backlog drains oldest-first', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'late.example', slug: 'late', nextFetchAt: at('2026-09-01T00:00:00Z') })
      await seed(db, { id: 'later.example', slug: 'later', nextFetchAt: at('2026-09-02T00:00:00Z') })

      const due = await sources.due(db, at('2026-09-03T00:00:00Z'), 10)

      expect(due.map((row) => row.slug)).toEqual(['late', 'later'])
    })
  })

  it('includes a source that has never been fetched, whose next_fetch_at is null', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'new.example', slug: 'new', nextFetchAt: null })
      expect((await sources.due(db, at('2026-09-03T00:00:00Z'), 10)).map((row) => row.slug)).toEqual(['new'])
    })
  })

  it('leaves a source whose time has not come', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'soon.example', slug: 'soon', nextFetchAt: at('2026-09-04T00:00:00Z') })
      expect(await sources.due(db, at('2026-09-03T00:00:00Z'), 10)).toEqual([])
    })
  })

  // A blocked source is not on the site, so fetching it would be asking a publisher who requested removal for their
  // feed on every tick.
  it('never returns a blocked source, however overdue it looks', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'gone.example', slug: 'gone', blocked: true, nextFetchAt: at('2026-01-01T00:00:00Z') })
      expect(await sources.due(db, at('2026-09-03T00:00:00Z'), 10)).toEqual([])
    })
  })

  it('honours the limit, because a run has a cron budget', async () => {
    await withTestDb(async (db) => {
      for (const index of [1, 2, 3]) {
        await seed(db, { id: `s${index}.example`, slug: `s${index}`, nextFetchAt: at('2026-09-01T00:00:00Z') })
      }
      expect(await sources.due(db, at('2026-09-03T00:00:00Z'), 2)).toHaveLength(2)
    })
  })
})

describe('sources.directory', () => {
  const given = async (db: TestDatabase) => {
    await seed(db, { id: 'c.example', slug: 'charlie', trust: 'community' })
    await seed(db, { id: 'a.example', slug: 'alpha', trust: 'official' })
    await seed(db, { id: 'd.example', slug: 'delta', trust: 'unverified' })
    await seed(db, { id: 'b.example', slug: 'bravo', trust: 'developer' })
    await seed(db, { id: 'x.example', slug: 'blocked', trust: 'official', blocked: true })
  }

  it('orders by trust and then by slug, so the reviewed sources lead', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await sources.directory(db, { limit: 10, offset: 0 })).map((row) => row.slug)).toEqual([
        'alpha',
        'bravo',
        'charlie',
        'delta'
      ])
    })
  })

  it('never lists a blocked source', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const slugs = (await sources.directory(db, { limit: 10, offset: 0 })).map((row) => row.slug)

      expect(slugs).not.toContain('blocked')
    })
  })

  it('filters to one trust level', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect(
        (await sources.directory(db, { trust: 'community', limit: 10, offset: 0 })).map((row) => row.slug)
      ).toEqual(['charlie'])
    })
  })

  it('pages', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await sources.directory(db, { limit: 2, offset: 2 })).map((row) => row.slug)).toEqual([
        'charlie',
        'delta'
      ])
    })
  })
})

describe('finding a source in the directory', () => {
  const given = async (db: TestDatabase) => {
    await seed(db, { id: 'a.example', slug: 'alpha', name: 'AltStore', trust: 'official', appCount: 1 })
    await seed(db, { id: 'b.example', slug: 'bravo', name: 'Big Repo', subtitle: '100% emulators', appCount: 90 })
    await seed(db, { id: 'c.example', slug: 'charlie', name: 'Another Store', appCount: 20 })
  }
  const find = async (db: TestDatabase, options: Partial<Parameters<typeof sources.directory>[1]>) =>
    (await sources.directory(db, { limit: 10, offset: 0, ...options })).map((row) => row.slug)

  it('has the official ones, those a store vouches for and the rest when asked to, on whichever page', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await seed(db, { id: 'v.example', slug: 'vouched', name: 'Vouched', appCount: 2 })
      await seed(db, { id: 'w.example', slug: 'vouched-more', name: 'Vouched More', appCount: 5 })
      await db
        .update(sourcesTable)
        .set({ origins: ['altstore-pal-trusted'] })
        .where(inArray(sourcesTable.slug, ['vouched', 'vouched-more']))
      // Whether it answers today is said on its row, and moves it nowhere.
      await db.update(sourcesTable).set({ status: 'error' }).where(eq(sourcesTable.slug, 'bravo'))

      const tiered = ['alpha', 'vouched-more', 'vouched', 'bravo', 'charlie']
      expect(await find(db, { isTiered: true })).toEqual(tiered)
      expect(await find(db, { isTiered: true, limit: 2, offset: 2 })).toEqual(tiered.slice(2, 4))
      expect(await find(db, {})).not.toEqual(tiered)
    })
  })

  it('has a source with nothing in it last, whoever vouches for it, and last of the official ones', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await seed(db, { id: 'e.example', slug: 'empty-official', name: 'A', trust: 'official', appCount: 0 })
      await seed(db, { id: 'n.example', slug: 'never-read', trust: 'unverified', appCount: 0 })
      await db
        .update(sourcesTable)
        .set({ origins: ['sidestore-default'] })
        .where(eq(sourcesTable.slug, 'never-read'))

      expect(await find(db, { isTiered: true })).toEqual(['alpha', 'empty-official', 'bravo', 'charlie', 'never-read'])
    })
  })

  it('goes by what the reader’s store can install in each tier', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const app = { name: 'App', kinds: ['pal' as const] }
      await db.insert(appsTable).values([
        { ...app, sourceId: 'b.example', bundleId: 'com.a' },
        { ...app, sourceId: 'c.example', bundleId: 'com.a' },
        { ...app, sourceId: 'c.example', bundleId: 'com.b' }
      ])

      expect(await find(db, { isTiered: true, kinds: ['pal'] })).toEqual(['charlie', 'bravo'])
    })
  })

  it('finds every word of a query in the name or the line, whatever its case, and counts the same', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect(await find(db, { query: 'STORE' })).toEqual(['charlie', 'alpha'])
      expect(await find(db, { query: ' big  emulators ' })).toEqual(['bravo'])
      expect(await find(db, { query: 'big store' })).toEqual([])
      expect(await sources.directoryTotal(db, { query: 'store' })).toBe(2)
    })
  })

  it('finds a name whatever its accents and its case, however the reader spells it', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'r.example', slug: 'radio', name: 'Rádio J-Hero' })
      await seed(db, { id: 'o.example', slug: 'oel', name: 'ÖL Đồ' })

      expect(await find(db, { query: 'radio' })).toEqual(['radio'])
      expect(await find(db, { query: 'RÁDIO' })).toEqual(['radio'])
      expect(await find(db, { query: 'öl' })).toEqual(['oel'])
      expect(await find(db, { query: 'ol do' })).toEqual(['oel'])
    })
  })

  it('takes a sign for a character and not for a pattern', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect(await find(db, { query: '100%' })).toEqual(['bravo'])
      expect(await find(db, { query: '%' })).toEqual(['bravo'])
      expect(await find(db, { query: '_' })).toEqual([])
    })
  })
})

describe('sources.directoryTotal', () => {
  // The page needs to know how many pages there are, and a count is a different query from a page of rows. It
  // lives beside `directory` so the two cannot disagree about what "visible" means.
  it('counts what the directory would list, and nothing blocked', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'a.example', slug: 'alpha', trust: 'official' })
      await seed(db, { id: 'b.example', slug: 'bravo', trust: 'community' })
      await seed(db, { id: 'x.example', slug: 'blocked', blocked: true })

      expect(await sources.directoryTotal(db, {})).toBe(2)
      expect(await sources.directoryTotal(db, { trust: 'official' })).toBe(1)
    })
  })
})

describe('sources.lastIndexedAt', () => {
  it('reports when a run last read a feed successfully', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'a.example', slug: 'alpha' })
      await seed(db, { id: 'b.example', slug: 'bravo' })
      await db
        .update(sourcesTable)
        .set({ status: 'ok', lastFetchedAt: new Date('2026-09-01T00:00:00.000Z') })
        .where(eq(sourcesTable.id, 'a.example'))
      await db
        .update(sourcesTable)
        .set({ status: 'ok', lastFetchedAt: new Date('2026-09-03T00:00:00.000Z') })
        .where(eq(sourcesTable.id, 'b.example'))

      expect((await sources.lastIndexedAt(db))?.toISOString()).toBe('2026-09-03T00:00:00.000Z')
    })
  })

  it('reports nothing on a deployment no run has reached, rather than a date', async () => {
    // A fresh database is not a broken one, and the health route says which it is.
    await withTestDb(async (db) => {
      await seed(db, { id: 'a.example', slug: 'alpha' })

      expect(await sources.lastIndexedAt(db)).toBeNull()
    })
  })
})

describe('sources.top and the directory’s order', () => {
  interface Ranked {
    id: string
    trust?: 'official' | 'developer' | 'community' | 'unverified'
    appCount: number
    status: 'ok' | 'error' | 'never'
    blocked?: boolean
  }

  const given = async (db: TestDatabase, rows: readonly Ranked[]) => {
    for (const row of rows) {
      await db.insert(sourcesTable).values({
        id: row.id,
        slug: row.id.replaceAll(/[^a-z0-9]+/g, '-'),
        url: `https://${row.id}`,
        name: row.id,
        trust: row.trust ?? 'unverified',
        appCount: row.appCount,
        status: row.status,
        blocked: row.blocked ?? false
      })
    }
  }

  const CORPUS: readonly Ranked[] = [
    { id: 'big.example', trust: 'unverified', appCount: 100, status: 'ok' },
    { id: 'official.example', trust: 'official', appCount: 6, status: 'ok' },
    { id: 'dev.example', trust: 'developer', appCount: 6, status: 'ok' },
    { id: 'down.example', trust: 'developer', appCount: 40, status: 'error' },
    { id: 'empty.example', trust: 'community', appCount: 0, status: 'ok' },
    { id: 'gone.example', trust: 'official', appCount: 500, status: 'ok', blocked: true }
  ]

  it('ranks the top sources by a store’s word, then by apps carried, healthy first, the tie broken by trust', async () => {
    await withTestDb(async (db) => {
      await given(db, CORPUS)
      expect((await sources.top(db, 10)).map((row) => row.id)).toEqual([
        'official.example',
        'big.example',
        'dev.example',
        'down.example'
      ])
    })
  })

  it('puts the ones a store’s own list names first, however few apps they carry', async () => {
    await withTestDb(async (db) => {
      await given(db, CORPUS)
      await db
        .update(sourcesTable)
        .set({ origins: ['seed', 'sidestore-default'] })
        .where(eq(sourcesTable.id, 'dev.example'))

      expect((await sources.top(db, 10)).map((row) => row.id)).toEqual([
        'official.example',
        'dev.example',
        'big.example',
        'down.example'
      ])
      // The limit counts what is left after that, so the first tier is never cut for a bigger source.
      expect((await sources.top(db, 2)).map((row) => row.id)).toEqual(['official.example', 'dev.example'])
    })
  })

  it('has two sources of one name once: the one vouched for, or else the one with more apps', async () => {
    await withTestDb(async (db) => {
      await given(db, CORPUS)
      const call = async (id: string, name: string) =>
        db.update(sourcesTable).set({ name }).where(eq(sourcesTable.id, id))
      await call('big.example', 'Shelf')
      await call('official.example', ' shelf')
      expect((await sources.top(db, 10)).map((row) => row.id)).toEqual([
        'official.example',
        'dev.example',
        'down.example'
      ])

      await call('official.example', 'Its own')
      await call('dev.example', 'Shelf')
      expect((await sources.top(db, 10)).map((row) => row.id)).toEqual([
        'official.example',
        'big.example',
        'down.example'
      ])
    })
  })

  it('puts a store’s own source before one its list names, though that one carries more, and keeps it of two', async () => {
    await withTestDb(async (db) => {
      await given(db, CORPUS)
      await db
        .update(sourcesTable)
        .set({ origins: ['altstore-pal-trusted'] })
        .where(eq(sourcesTable.id, 'big.example'))
      const ids = async () => (await sources.top(db, 10)).map((row) => row.id)
      expect(await ids()).toEqual(['official.example', 'big.example', 'dev.example', 'down.example'])

      await db.update(sourcesTable).set({ name: 'AltStore' }).where(eq(sourcesTable.id, 'big.example'))
      await db.update(sourcesTable).set({ name: 'AltStore' }).where(eq(sourcesTable.id, 'official.example'))
      expect(await ids()).toEqual(['official.example', 'dev.example', 'down.example'])
    })
  })

  it('never lists a mature source, though a store’s list names it', async () => {
    await withTestDb(async (db) => {
      await given(db, CORPUS)
      await db
        .update(sourcesTable)
        .set({ origins: ['altstore-pal-trusted'], flags: ['nsfw'] })
        .where(eq(sourcesTable.id, 'big.example'))
      await db.update(sourcesTable).set({ feedNsfw: true }).where(eq(sourcesTable.id, 'dev.example'))

      expect((await sources.top(db, 10)).map((row) => row.id)).toEqual(['official.example', 'down.example'])
    })
  })

  it('never lists a failing source before a working one, whoever vouches for it', async () => {
    await withTestDb(async (db) => {
      await given(db, CORPUS)
      await db.update(sourcesTable).set({ trust: 'official' }).where(eq(sourcesTable.id, 'down.example'))

      expect((await sources.top(db, 10)).map((row) => row.id).at(-1)).toBe('down.example')
    })
  })

  it('never lists a source with no name, which is one no run has read', async () => {
    await withTestDb(async (db) => {
      await given(db, CORPUS)
      await db.update(sourcesTable).set({ name: null }).where(eq(sourcesTable.id, 'official.example'))

      expect((await sources.top(db, 10)).map((row) => row.id)).toEqual(['big.example', 'dev.example', 'down.example'])
    })
  })

  it('never lists an empty source or a blocked one among the top', async () => {
    await withTestDb(async (db) => {
      await given(db, CORPUS)
      const ids = (await sources.top(db, 10)).map((row) => row.id)

      expect(ids).not.toContain('empty.example')
      expect(ids).not.toContain('gone.example')
    })
  })

  it('honours the limit', async () => {
    await withTestDb(async (db) => {
      await given(db, CORPUS)
      expect(await sources.top(db, 2)).toHaveLength(2)
    })
  })

  it('orders the directory the same way, with the empty and the offline last', async () => {
    await withTestDb(async (db) => {
      await given(db, CORPUS)
      expect((await sources.directory(db, { limit: 10, offset: 0 })).map((row) => row.id)).toEqual([
        'big.example',
        'official.example',
        'dev.example',
        'down.example',
        'empty.example'
      ])
    })
  })
})

describe('sources.top for one category', () => {
  it('ranks sources by how many apps they carry in that category, and lists none that carry none there', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'a.example', slug: 'alpha' })
      await seed(db, { id: 'b.example', slug: 'bravo' })
      await seed(db, { id: 'x.example', slug: 'blocked', blocked: true })
      const app = (sourceId: string, bundleId: string, category: string) =>
        db.insert(appsTable).values({ sourceId, bundleId, name: bundleId, category })
      await app('a.example', 'com.g1', 'games')
      await app('a.example', 'com.g2', 'games')
      await app('b.example', 'com.g1', 'games')
      await app('b.example', 'com.u1', 'utilities')
      await app('b.example', 'com.u2', 'utilities')
      await app('x.example', 'com.g1', 'games')
      await app('x.example', 'com.g2', 'games')
      await app('x.example', 'com.g3', 'games')

      expect((await sources.top(db, 10, 'games')).map((row) => row.slug)).toEqual(['alpha', 'bravo'])
      expect((await sources.top(db, 10, 'utilities')).map((row) => row.slug)).toEqual(['bravo'])
      expect((await sources.top(db, 1, 'games')).map((row) => row.slug)).toEqual(['alpha'])
    })
  })
})

describe('sources under a store’s scope', () => {
  const PAL = { kinds: ['pal'] } as const

  const given = async (db: TestDatabase) => {
    await seed(db, { id: 'a.example', slug: 'alpha', trust: 'official' })
    await seed(db, { id: 'b.example', slug: 'bravo', trust: 'community' })
    await seed(db, { id: 'c.example', slug: 'charlie', trust: 'developer' })
    await db.update(sourcesTable).set({ name: sourcesTable.slug, appCount: 3, status: 'ok' })
    const app = (sourceId: string, bundleId: string, kinds: string[]) =>
      db.insert(appsTable).values({ sourceId, bundleId, name: bundleId, category: 'games', kinds })
    await app('a.example', 'com.a1', ['pal'])
    await app('a.example', 'com.a2', ['ipa'])
    await app('a.example', 'com.a3', ['ipa'])
    await app('b.example', 'com.b1', ['pal'])
    await app('b.example', 'com.b2', ['pal', 'ipa'])
    await app('b.example', 'com.b3', ['pal'])
    await app('c.example', 'com.c1', ['ipa'])
    await app('c.example', 'com.c2', ['ipa'])
    await app('c.example', 'com.c3', ['ipa'])
  }

  it('the top sources are ranked by what the store can install, and one with nothing is not there', async () => {
    await withTestDb(async (db) => {
      await given(db)
      // No store vouches for either, so the count alone decides.
      await db.update(sourcesTable).set({ trust: 'developer' }).where(eq(sourcesTable.id, 'a.example'))
      const rows = await sources.top(db, 10, undefined, PAL)

      expect(rows.map((row) => row.slug)).toEqual(['bravo', 'alpha'])
      expect(rows.map((row) => row.appCount)).toEqual([3, 1])
    })
  })

  it('a category’s top sources honour the scope too', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect((await sources.top(db, 10, 'games', PAL)).map((row) => row.slug)).toEqual(['bravo', 'alpha'])
    })
  })

  it('the directory lists and counts the sources with something for the store', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const rows = await sources.directory(db, { limit: 10, offset: 0, kinds: ['pal'] })

      expect(rows.map((row) => row.slug)).toEqual(['bravo', 'alpha'])
      expect(rows[0]?.appCount).toBe(3)
      expect(await sources.directoryTotal(db, { kinds: ['pal'] })).toBe(2)
      expect(await sources.directoryTotal(db, { trust: 'official', kinds: ['pal'] })).toBe(1)
    })
  })
})

describe('sources.forFlagReview', () => {
  it('gives each source with its flags, its feed’s claim and who it says made each app', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'b.example', slug: 'bravo', trust: 'community' })
      await seed(db, { id: 'a.example', slug: 'alpha' })
      await db
        .update(sourcesTable)
        .set({ flags: ['tweaked'], feedNsfw: true })
        .where(eq(sourcesTable.id, 'a.example'))
      await db.insert(appsTable).values([
        { sourceId: 'a.example', bundleId: 'com.two', name: 'Two' },
        { sourceId: 'a.example', bundleId: 'com.one', name: 'One', developer: 'Someone' }
      ])

      expect(await sources.forFlagReview(db)).toEqual([
        {
          slug: 'alpha',
          trust: 'unverified',
          flags: ['tweaked'],
          feedNsfw: true,
          apps: [
            { bundleId: 'com.one', developer: 'Someone' },
            { bundleId: 'com.two', developer: null }
          ]
        },
        { slug: 'bravo', trust: 'community', flags: [], feedNsfw: false, apps: [] }
      ])
    })
  })

  it('leaves out a blocked source, which is on no page and needs no label', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'x.example', blocked: true })
      expect(await sources.forFlagReview(db)).toEqual([])
    })
  })
})

describe('sources.withLastReached', () => {
  const log = async (db: TestDatabase, sourceId: string, day: number, status: string) =>
    db.insert(fetchLogTable).values({ sourceId, at: new Date(Date.UTC(2026, 11, day)), status })

  it('is the newest fetch that was answered, changed or not, and not the newest attempt', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'a.example', slug: 'alpha' })
      await log(db, 'a.example', 1, 'ok')
      await log(db, 'a.example', 5, 'unchanged')
      await log(db, 'a.example', 9, 'http-error')
      await log(db, 'a.example', 10, 'unparseable')

      const rows = await sources.withLastReached(db)
      expect(rows.map((row) => [row.source.slug, row.lastReachedAt])).toEqual([
        ['alpha', new Date(Date.UTC(2026, 11, 5))]
      ])
    })
  })

  it('is nothing for a source that never was, and leaves out a blocked one', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'b.example', slug: 'beta' })
      await seed(db, { id: 'a.example', slug: 'alpha' })
      await seed(db, { id: 'c.example', slug: 'gone', blocked: true })
      await log(db, 'a.example', 9, 'dns')

      const rows = await sources.withLastReached(db)
      expect(rows.map((row) => [row.source.slug, row.lastReachedAt])).toEqual([
        ['alpha', null],
        ['beta', null]
      ])
    })
  })
  it('walks each source’s log from the newest fetch, by the index, without sorting it', async () => {
    await withTestDb(async (db) => {
      const prepare = vi.spyOn(DatabaseSync.prototype, 'prepare')
      await sources.withLastReached(db)
      const file = prepare.mock.contexts[0] as DatabaseSync
      const query = prepare.mock.calls[0]![0]
      prepare.mockRestore()
      const plan = file.prepare(`explain query plan ${query}`).all()
      const log = plan.find((step) => String(step['detail']).includes('fetch_log'))

      // A sort of the log would be a second step under the subquery. The one the plan does have is of the sources.
      expect(plan.filter((step) => step['parent'] === log?.['parent']).map((step) => step['detail'])).toEqual([
        'SEARCH fetch_log USING INDEX fetch_log_source_at_idx (source_id=?)'
      ])
    })
  })
})

describe('sources.lastReachedAt', () => {
  it('is the newest fetch that was answered, changed or not, and not the newest attempt', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'a.example', slug: 'alpha' })
      await seed(db, { id: 'b.example', slug: 'beta' })
      await db.insert(fetchLogTable).values([
        { sourceId: 'a.example', at: new Date(Date.UTC(2026, 11, 1)), status: 'ok' },
        { sourceId: 'a.example', at: new Date(Date.UTC(2026, 11, 5)), status: 'unchanged' },
        { sourceId: 'a.example', at: new Date(Date.UTC(2026, 11, 9)), status: 'http-error' },
        { sourceId: 'b.example', at: new Date(Date.UTC(2026, 11, 8)), status: 'ok' }
      ])

      expect(await sources.lastReachedAt(db, 'a.example')).toEqual(new Date(Date.UTC(2026, 11, 5)))
    })
  })

  it('is null for a source that never was', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'a.example', slug: 'alpha' })
      await db.insert(fetchLogTable).values({ sourceId: 'a.example', at: new Date(), status: 'dns' })

      expect(await sources.lastReachedAt(db, 'a.example')).toBeNull()
    })
  })
})

describe('sources.search', () => {
  const given = async (db: TestDatabase) => {
    await db.insert(sourcesTable).values([
      { id: 'big', slug: 'big', url: 'https://big', trust: 'community', name: 'All the STiX things', appCount: 90 },
      { id: 'stix', slug: 'stix', url: 'https://stix', trust: 'developer', name: 'STiX', appCount: 1 },
      { id: 'apps', slug: 'stix-apps', url: 'https://apps', trust: 'developer', name: 'STiX Apps', appCount: 2 },
      {
        id: 'line',
        slug: 'line',
        url: 'https://line',
        trust: 'community',
        name: 'Other',
        subtitle: 'By stix',
        appCount: 3
      },
      { id: 'gone', slug: 'gone', url: 'https://gone', trust: 'official', name: 'STiX', appCount: 9, blocked: true }
    ])
  }

  it('finds a source by its name or its line, whatever the capitals, the name typed first', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const page = await sources.search(db, ' StiX ', { limit: 10 })

      expect(page.rows.map((row) => row.slug)).toEqual(['stix', 'stix-apps', 'big', 'line'])
      expect(page.total).toBe(4)
    })
  })

  it('finds a name whatever its accents and its capitals, as the directory does', async () => {
    await withTestDb(async (db) => {
      await db.insert(sourcesTable).values([
        { id: 'r', slug: 'r', url: 'https://r', trust: 'community', name: 'Rádio J-Hero' },
        { id: 'o', slug: 'o', url: 'https://o', trust: 'community', name: 'Other', subtitle: 'ÖL und Gas' }
      ])
      const slugs = async (query: string) =>
        (await sources.search(db, query, { limit: 10 })).rows.map((row) => row.slug)

      expect(await slugs('radio')).toEqual(['r'])
      expect(await slugs('RÁDIO j')).toEqual(['r'])
      expect(await slugs('öl')).toEqual(['o'])
    })
  })

  it('finds the words in any order, the last of them as a beginning', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect((await sources.search(db, 'apps sti', { limit: 10 })).rows.map((row) => row.slug)).toContain('stix-apps')
      expect(await sources.search(db, 'apps zzz', { limit: 10 })).toEqual({ rows: [], total: 0 })
    })
  })

  it.each(['"', '*', '\0', '"" **'])('finds nothing for %j, which holds no word', async (query) => {
    await withTestDb(async (db) => {
      await db.insert(sourcesTable).values({
        id: 'star',
        slug: 'star',
        url: 'https://star',
        trust: 'community',
        name: 'The "Star" *'
      })

      expect(await sources.search(db, query, { limit: 10 })).toEqual({ rows: [], total: 0 })
    })
  })

  it('is searched for the first words of a pasted article, and is no error', async () => {
    await withTestDb(async (db) => {
      await db
        .insert(sourcesTable)
        .values({ id: 'stix', slug: 'stix', url: 'https://stix', trust: 'community', name: 'STiX' })

      const page = await sources.search(db, 'stix '.repeat(5000), { limit: 10 })
      expect(page.rows.map((row) => row.slug)).toEqual(['stix'])
      expect(await sources.search(db, 'zzz '.repeat(5000), { limit: 10 })).toEqual({ rows: [], total: 0 })
    })
  })

  it('has a name with a word that begins so before one that holds it inside a word', async () => {
    await withTestDb(async (db) => {
      const named = { trust: 'community' } as const
      await db.insert(sourcesTable).values([
        { ...named, id: 'crisp', slug: 'crisp', url: 'https://crisp', name: 'Crisp Tools', appCount: 90 },
        { ...named, id: 'line', slug: 'line', url: 'https://line', name: 'Other', subtitle: 'Spotify', appCount: 95 },
        { ...named, id: 'mine', slug: 'mine', url: 'https://mine', name: 'My Spotify', appCount: 1 },
        { ...named, id: 'first', slug: 'first', url: 'https://first', name: 'Spotted', appCount: 1 }
      ])

      expect((await sources.search(db, 'sp', { limit: 10 })).rows.map((row) => row.slug)).toEqual([
        'first',
        'mine',
        'crisp',
        'line'
      ])
    })
  })

  it('counts every match, not the page, and takes a reader’s % for a character', async () => {
    await withTestDb(async (db) => {
      await given(db)

      expect(await sources.search(db, 'stix', { limit: 1 })).toMatchObject({ rows: [{ slug: 'stix' }], total: 4 })
      expect(await sources.search(db, '%', { limit: 10 })).toEqual({ rows: [], total: 0 })
      expect(await sources.search(db, '  ', { limit: 10 })).toEqual({ rows: [], total: 0 })
    })
  })

  it('leaves out a source with nothing the reader’s store can install, and counts only what it can', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db.insert(appsTable).values([
        { sourceId: 'stix', bundleId: 'com.a', name: 'A', kinds: ['pal'] },
        { sourceId: 'apps', bundleId: 'com.b', name: 'B', kinds: ['ipa'] }
      ])
      const page = await sources.search(db, 'stix', { limit: 10, kinds: ['pal'] })

      expect(page.rows.map((row) => [row.slug, row.appCount])).toEqual([['stix', 1]])
      expect(page.total).toBe(1)
    })
  })
})
