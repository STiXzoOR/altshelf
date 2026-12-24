import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { news } from '../../src/repository/news.ts'
import { appsTable } from '../../src/schema/apps.ts'
import { catalogTable } from '../../src/schema/catalog.ts'
import { newsTable } from '../../src/schema/news.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'

const SOURCE = 'a.example'

const seedSource = async (db: TestDatabase) =>
  db.insert(sourcesTable).values({ id: SOURCE, slug: 'alpha', url: `https://${SOURCE}`, trust: 'community' })

const seed = async (db: TestDatabase, identifier: string, date: Date | null) =>
  db.insert(newsTable).values({ sourceId: SOURCE, identifier, title: identifier, date })

describe('news.forSource', () => {
  it('returns the newest item first', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await seed(db, 'older', new Date('2026-01-01T00:00:00.000Z'))
      await seed(db, 'newest', new Date('2026-09-01T00:00:00.000Z'))
      await seed(db, 'middle', new Date('2026-05-01T00:00:00.000Z'))

      expect((await news.forSource(db, SOURCE)).map((row) => row.identifier)).toEqual(['newest', 'middle', 'older'])
    })
  })

  // Postgres sorts nulls first in a descending order, which would put an item nobody dated above today's.
  it('puts an undated item last rather than first', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await seed(db, 'undated', null)
      await seed(db, 'dated', new Date('2026-01-01T00:00:00.000Z'))

      expect((await news.forSource(db, SOURCE)).map((row) => row.identifier)).toEqual(['dated', 'undated'])
    })
  })
})

describe('news.recent', () => {
  const OTHER = 'b.example'

  const given = async (db: TestDatabase) => {
    await seedSource(db)
    await db.insert(sourcesTable).values({ id: OTHER, slug: 'bravo', url: `https://${OTHER}`, trust: 'official' })
    await seed(db, 'older', new Date('2026-01-01T00:00:00.000Z'))
    await db
      .insert(newsTable)
      .values({ sourceId: OTHER, identifier: 'newest', title: 'newest', date: new Date('2026-09-01T00:00:00.000Z') })
  }

  it('returns items across sources, newest first, with the slug that carries each', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const rows = await news.recent(db, 20)

      expect(rows.map((row) => row.identifier)).toEqual(['newest', 'older'])
      expect(rows[0]?.sourceSlug).toBe('bravo')
      expect(rows[0]?.sourceName).toBeNull()
      expect(rows[1]?.sourceSlug).toBe('alpha')
    })
  })

  it('drops an item whose source is blocked', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db.update(sourcesTable).set({ blocked: true }).where(eq(sourcesTable.id, OTHER))

      expect((await news.recent(db, 20)).some((row) => row.sourceSlug === 'bravo')).toBe(false)
    })
  })

  it('honours the limit, because the page shows a page', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect(await news.recent(db, 1)).toHaveLength(1)
    })
  })
})

describe('news.recent and the apps items name', () => {
  it('carries the app an item names, as the same source lists it', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await db.insert(appsTable).values({ sourceId: SOURCE, bundleId: 'com.example.one', name: 'One' })
      await db
        .insert(newsTable)
        .values({ sourceId: SOURCE, identifier: 'about-one', title: 'About One', appBundleId: 'com.example.one' })
      await db.insert(newsTable).values({ sourceId: SOURCE, identifier: 'general', title: 'General' })

      const rows = await news.recent(db, 20)

      expect(rows.find((row) => row.identifier === 'about-one')?.app?.name).toBe('One')
      expect(rows.find((row) => row.identifier === 'general')?.app).toBeNull()
    })
  })

  it('carries no app for an item naming one the source does not list', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await db
        .insert(newsTable)
        .values({ sourceId: SOURCE, identifier: 'ghost', title: 'Ghost', appBundleId: 'com.example.missing' })

      expect((await news.recent(db, 20))[0]?.app).toBeNull()
    })
  })
})

describe('news.recent under a store’s scope', () => {
  const PAL = { kinds: ['pal'] } as const

  it('keeps an item whose source has something the store can install, and drops one whose source has not', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await db
        .insert(sourcesTable)
        .values({ id: 'b.example', slug: 'bravo', url: 'https://b.example', trust: 'official' })
      await db.insert(appsTable).values({ sourceId: SOURCE, bundleId: 'com.market', name: 'Market', kinds: ['pal'] })
      await db
        .insert(appsTable)
        .values({ sourceId: 'b.example', bundleId: 'com.archive', name: 'Archive', kinds: ['ipa'] })
      await seed(db, 'ours', new Date('2026-09-01T00:00:00.000Z'))
      await db.insert(newsTable).values({
        sourceId: 'b.example',
        identifier: 'theirs',
        title: 'theirs',
        date: new Date('2026-09-02T00:00:00.000Z')
      })

      expect((await news.recent(db, 20, PAL)).map((row) => row.identifier)).toEqual(['ours'])
      expect((await news.recent(db, 20)).map((row) => row.identifier)).toEqual(['theirs', 'ours'])
    })
  })

  it('names the app only when the store can install it', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await db.insert(appsTable).values({ sourceId: SOURCE, bundleId: 'com.market', name: 'Market', kinds: ['pal'] })
      await db.insert(appsTable).values({ sourceId: SOURCE, bundleId: 'com.archive', name: 'Archive', kinds: ['ipa'] })
      await db
        .insert(newsTable)
        .values({ sourceId: SOURCE, identifier: 'about-archive', title: 'About', appBundleId: 'com.archive' })

      expect((await news.recent(db, 20, PAL))[0]?.app).toBeNull()
      expect((await news.recent(db, 20))[0]?.app?.name).toBe('Archive')
    })
  })
})

describe('a pinned item (2026-09-07)', () => {
  const FUTURE = new Date('2050-01-02T00:00:00.000Z')

  it('leads its own source’s news', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await seed(db, 'today', new Date('2026-09-01T00:00:00.000Z'))
      await seed(db, 'pinned', FUTURE)

      expect((await news.forSource(db, SOURCE)).map((row) => row.identifier)).toEqual(['pinned', 'today'])
    })
  })

  it('stays out of the feed that runs across sources, where a date in 2050 would sit first forever', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await seed(db, 'today', new Date('2026-09-01T00:00:00.000Z'))
      await seed(db, 'pinned', FUTURE)

      expect((await news.recent(db, 20)).map((row) => row.identifier)).toEqual(['today'])
    })
  })
})

describe('news.recent and the source that published each item', () => {
  it('carries the source row, so a card without a picture can show its icon', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await seed(db, 'one', new Date('2026-09-01T00:00:00.000Z'))

      expect((await news.recent(db, 20))[0]?.source.slug).toBe('alpha')
    })
  })
})

describe('news.recent and mirrors (redesign spec §7.6)', () => {
  const DATE = new Date('2026-09-01T00:00:00.000Z')
  const MIRROR = 'mirror.example'

  const given = async (db: TestDatabase) => {
    await db
      .insert(sourcesTable)
      .values({ id: MIRROR, slug: 'a-mirror', url: `https://${MIRROR}`, trust: 'unverified' })
    await seedSource(db)
  }

  it('drops a second item with the same title and date from a mirror, keeping the more trusted source’s', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db.insert(newsTable).values({ sourceId: MIRROR, identifier: 'copy', title: 'Out now', date: DATE })
      await db.insert(newsTable).values({ sourceId: SOURCE, identifier: 'original', title: 'Out now', date: DATE })

      expect((await news.recent(db, 20)).map((row) => row.identifier)).toEqual(['original'])
      // Counted before the limit, so a mirror never costs the page a card.
      await seed(db, 'older', new Date('2026-08-01T00:00:00.000Z'))
      expect((await news.recent(db, 2)).map((row) => row.identifier)).toEqual(['original', 'older'])
    })
  })

  it('credits a repeated item to the source that is vouched for, whatever their slugs', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db
        .update(sourcesTable)
        .set({ trust: 'unverified', origins: ['sidestore-default'] })
        .where(eq(sourcesTable.id, SOURCE))
      await db.insert(newsTable).values({ sourceId: MIRROR, identifier: 'copy', title: 'Out now', date: DATE })
      await db.insert(newsTable).values({ sourceId: SOURCE, identifier: 'original', title: 'Out now', date: DATE })

      expect((await news.recent(db, 20)).map((row) => row.identifier)).toEqual(['original'])
    })
  })

  it('keeps the same title on another date, and two of one source’s own', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db.insert(newsTable).values([
        { sourceId: SOURCE, identifier: 'one', title: 'Update', date: DATE },
        { sourceId: SOURCE, identifier: 'two', title: 'Update', date: DATE },
        { sourceId: MIRROR, identifier: 'earlier', title: 'Update', date: new Date('2026-08-01T00:00:00.000Z') }
      ])

      expect((await news.recent(db, 20)).map((row) => row.identifier).toSorted()).toEqual(['earlier', 'one', 'two'])
    })
  })

  it('keeps the mirror’s when the store can install nothing of the other source’s', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db.insert(appsTable).values({ sourceId: SOURCE, bundleId: 'com.ipa', name: 'Archive', kinds: ['ipa'] })
      await db.insert(appsTable).values({ sourceId: MIRROR, bundleId: 'com.pal', name: 'Market', kinds: ['pal'] })
      await db.insert(newsTable).values({ sourceId: MIRROR, identifier: 'copy', title: 'Out now', date: DATE })
      await db.insert(newsTable).values({ sourceId: SOURCE, identifier: 'original', title: 'Out now', date: DATE })

      expect((await news.recent(db, 20, { kinds: ['pal'] })).map((row) => row.identifier)).toEqual(['copy'])
    })
  })
})

describe('news.newestOfEach', () => {
  it('names each source with news, with the day of its newest that is not pinned', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await db.insert(sourcesTable).values(
        ['bravo', 'quiet', 'gone'].map((slug) => ({
          id: slug,
          slug,
          url: `https://${slug}.example`,
          trust: 'community' as const,
          blocked: slug === 'gone'
        }))
      )
      const now = new Date('2026-09-02T00:00:00.000Z')
      const newest = new Date('2026-08-20T00:00:00.000Z')
      const pinned = new Date('2050-01-01T00:00:00.000Z')
      await db.insert(newsTable).values([
        { sourceId: SOURCE, identifier: 'old', title: 'Old', date: new Date('2026-01-01T00:00:00.000Z') },
        { sourceId: SOURCE, identifier: 'new', title: 'New', date: newest },
        { sourceId: SOURCE, identifier: 'pinned', title: 'Pinned', date: pinned },
        { sourceId: 'bravo', identifier: 'pinned', title: 'Pinned here', date: pinned },
        { sourceId: 'gone', identifier: 'x', title: 'X', date: newest }
      ])

      expect(await news.newestOfEach(db, now)).toEqual([
        { sourceSlug: 'alpha', date: newest },
        { sourceSlug: 'bravo', date: null }
      ])
    })
  })
})

describe('news.recent with one item of each source', () => {
  it('takes the newest of each, before the limit, and an undated one only where there is nothing else', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await db
        .insert(sourcesTable)
        .values({ id: 'b.example', slug: 'bravo', url: 'https://b.example', trust: 'community' })
      const on = (day: number) => new Date(Date.UTC(2026, 7, day))
      await db
        .insert(newsTable)
        .values([
          ...[9, 8, 7].map((day) => ({ sourceId: SOURCE, identifier: `a${day}`, title: `A ${day}`, date: on(day) })),
          { sourceId: SOURCE, identifier: 'undated', title: 'Undated' },
          { sourceId: 'b.example', identifier: 'b1', title: 'B 1', date: on(1) }
        ])
      const read = async (limit: number, isOnePerSource: boolean) =>
        (await news.recent(db, limit, undefined, undefined, { isOnePerSource })).map((row) => row.identifier)

      expect(await read(2, true)).toEqual(['a9', 'b1'])
      expect(await read(2, false)).toEqual(['a9', 'a8'])
    })
  })
})

describe('news.recent and whose clock decides what is pinned', () => {
  it('measures from the instant it is given', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await seed(db, 'before', new Date('2026-09-01T00:00:00.000Z'))
      await seed(db, 'after', new Date('2026-09-03T00:00:00.000Z'))

      const rows = await news.recent(db, 20, undefined, new Date('2026-09-02T00:00:00.000Z'))

      expect(rows.map((row) => row.identifier)).toEqual(['before'])
    })
  })
})

describe('news.bySlug, one item on its own page', () => {
  const PAL = 'com.example.pal'

  const given = async (db: TestDatabase) => {
    await seedSource(db)
    await db.insert(appsTable).values({ sourceId: SOURCE, bundleId: PAL, name: 'Pal', kinds: ['pal'] })
    await db
      .insert(newsTable)
      .values({ sourceId: SOURCE, identifier: 'about/one', title: 'About one', appBundleId: PAL })
  }

  it('answers with the item, its source and the app it names', async () => {
    await withTestDb(async (db) => {
      await given(db)
      const row = await news.bySlug(db, 'alpha', 'about/one')

      expect(row?.title).toBe('About one')
      expect(row?.sourceSlug).toBe('alpha')
      expect(row?.app?.name).toBe('Pal')
    })
  })

  it('names the app only when the store can install it', async () => {
    await withTestDb(async (db) => {
      await given(db)

      const row = await news.bySlug(db, 'alpha', 'about/one', { kinds: ['ipa'] })

      expect(row?.title).toBe('About one')
      expect(row?.app).toBeNull()
    })
  })

  it('hands over the recommended copy where the source’s own will not do, and a store can install that one', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db.insert(catalogTable).values({
        bundleId: PAL,
        canonicalSourceId: 'b.example',
        sourceIds: [SOURCE, 'b.example'],
        sourceCount: 2,
        name: 'Pal',
        kinds: ['pal', 'ipa']
      })

      expect((await news.bySlug(db, 'alpha', 'about/one', { kinds: ['ipa'] }))?.recommended?.name).toBe('Pal')
      expect((await news.bySlug(db, 'alpha', 'about/one', { kinds: ['pal'] }))?.recommended).toBeNull()
      expect((await news.bySlug(db, 'alpha', 'about/one', { kinds: ['tipa'] }))?.recommended).toBeNull()
    })
  })

  it('has nothing for another source’s slug, an item that is not there, or a source that asked to be removed', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db
        .insert(sourcesTable)
        .values({ id: 'b.example', slug: 'bravo', url: 'https://b.example', trust: 'official' })

      expect(await news.bySlug(db, 'bravo', 'about/one')).toBeUndefined()
      expect(await news.bySlug(db, 'alpha', 'nothing')).toBeUndefined()

      await db.update(sourcesTable).set({ blocked: true }).where(eq(sourcesTable.id, SOURCE))
      expect(await news.bySlug(db, 'alpha', 'about/one')).toBeUndefined()
    })
  })
})

describe('news with pictures that a reader has to ask for', () => {
  const APP = 'com.example.app'

  const read = async (db: TestDatabase) => ({
    recent: (await news.recent(db, 20))[0]?.isMature,
    source: (await news.forSource(db, SOURCE))[0]?.isMature,
    one: (await news.bySlug(db, 'alpha', 'one'))?.isMature
  })

  const given = async (db: TestDatabase) => {
    await seedSource(db)
    await db.insert(newsTable).values({ sourceId: SOURCE, identifier: 'one', title: 'One', appBundleId: APP })
  }

  it('is every item of a source that is flagged, or whose own feed says so', async () => {
    await withTestDb(async (db) => {
      await given(db)
      expect(await read(db)).toEqual({ recent: false, source: false, one: false })

      await db.update(sourcesTable).set({ flags: ['nsfw'] })
      expect(await read(db)).toEqual({ recent: true, source: true, one: true })

      await db.update(sourcesTable).set({ flags: [], feedNsfw: true })
      expect(await read(db)).toEqual({ recent: true, source: true, one: true })
    })
  })

  it('is an item about an app the catalogue calls mature, whichever source says it', async () => {
    await withTestDb(async (db) => {
      await given(db)
      await db.insert(catalogTable).values({
        bundleId: APP,
        canonicalSourceId: SOURCE,
        sourceIds: [SOURCE],
        sourceCount: 1,
        name: 'App',
        labels: ['mature']
      })

      expect(await read(db)).toEqual({ recent: true, source: true, one: true })
      // A store that cannot install the app leaves its name out, and its picture is no less mature for it.
      expect((await news.bySlug(db, 'alpha', 'one', { kinds: ['ipa'] }))?.isMature).toBe(true)
    })
  })
})
