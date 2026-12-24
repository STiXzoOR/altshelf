import { describe, expect, it } from 'vitest'
import { catalog } from '../../src/repository/catalog.ts'
import { news } from '../../src/repository/news.ts'
import { sources } from '../../src/repository/sources.ts'
import { today } from '../../src/repository/today.ts'
import { type AppInsert, appsTable } from '../../src/schema/apps.ts'
import { catalogTable } from '../../src/schema/catalog.ts'
import { newsTable } from '../../src/schema/news.ts'
import { type SourceInsert, sourcesTable } from '../../src/schema/sources.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'

interface SeedApp extends Partial<AppInsert> {
  name: string
}

/** The icon a source is shown by: its own, or its own app's (CONTEXT.md, Source). */
const seed = async (db: TestDatabase, source: Partial<SourceInsert>, apps: readonly SeedApp[]) => {
  await db
    .insert(sourcesTable)
    .values({ id: 'one', slug: 'one', url: 'https://one.example', trust: 'community', status: 'ok', ...source })
  for (const [index, app] of apps.entries()) {
    await db.insert(appsTable).values({
      sourceId: source.id ?? 'one',
      bundleId: `com.${index}`,
      iconUrl: `https://cdn.example.invalid/${index}.png`,
      kinds: ['ipa'],
      ...app
    })
  }
}
const icon = (index: number): string => `https://cdn.example.invalid/${index}.png`
const iconWith = async (source: Partial<SourceInsert>, apps: readonly SeedApp[]) =>
  withTestDb(async (db) => {
    await seed(db, source, apps)
    return (await sources.bySlug(db, 'one'))?.iconUrl
  })

describe('the icon of a source', () => {
  it('is its own where it has one', async () => {
    expect(await iconWith({ name: 'AltStore', iconUrl: 'https://own' }, [{ name: 'AltStore' }])).toBe('https://own')
  })

  it('is that of the app whose whole name begins its own, the longest of them', async () => {
    const apps = [{ name: 'Delta' }, { name: 'Side' }, { name: 'SideStore' }, { name: 'sidestore team' }]

    expect(await iconWith({ name: 'SideStore Official' }, apps)).toBe(icon(2))
    expect(await iconWith({ name: 'SideStore Team Picks' }, apps)).toBe(icon(3))
    expect(await iconWith({ name: 'Delta' }, apps)).toBe(icon(0))
    expect(await iconWith({ name: 'Delta’s apps', iconUrl: '' }, apps)).toBe(icon(0))
  })

  it('is not one whose name ends inside a word of its own', async () => {
    expect(await iconWith({ name: 'Deltas and more' }, [{ name: 'Delta' }, { name: 'Clip' }])).toBeNull()
    expect(await iconWith({ name: 'Caféteria' }, [{ name: 'Caf' }, { name: 'Clip' }])).toBeNull()
  })

  it('is the finished app’s before its beta’s, and passes over an app with no icon', async () => {
    const apps = [{ name: 'Clip', iconUrl: null }, { name: 'Clip', beta: true }, { name: 'Clip' }]

    expect(await iconWith({ name: 'Clip' }, apps)).toBe(icon(2))
  })

  it.each([
    ['Madari Repo', 'Madari Media'],
    ['osulazer Source', 'osu!'],
    ['StreamerApp Source', 'Streamer iOS'],
    ['轻松签源', '轻松签-ESign']
  ])('is the only app’s whose first word begins its own name: %s, %s', async (name, app) => {
    expect(await iconWith({ name }, [{ name: app }])).toBe(icon(0))
    expect(await iconWith({ name }, [{ name: app }, { name: 'Other' }])).toBeNull()
  })

  it.each([
    ['Soar Gaming', 'Skythor Casino'],
    ['Flyinghead', 'Flycast'],
    ['Atlas', 'A Tool'],
    [null, 'Tool']
  ])('is not an only app’s under another name: %s, %s', async (name, app) => {
    expect(await iconWith({ name }, [{ name: app }])).toBeNull()
  })

  it('is never an app’s where the source is labelled tweaked, whose apps are other people’s', async () => {
    const tweaked = { name: 'Instagram Mods', flags: ['tweaked' as const] }

    expect(await iconWith(tweaked, [{ name: 'Instagram' }])).toBeNull()
    expect(await iconWith(tweaked, [{ name: 'Instagram' }, { name: 'Other' }])).toBeNull()
    expect(await iconWith({ ...tweaked, iconUrl: 'https://own' }, [{ name: 'Instagram' }])).toBe('https://own')
  })

  it.each([{ flags: ['nsfw' as const] }, { feedNsfw: true }])(
    'is never a mature source’s app’s: %o',
    async (mature) => {
      expect(await iconWith({ name: 'Tool', ...mature }, [{ name: 'Tool' }])).toBeNull()
    }
  )

  it.each([
    { labels: ['mature' as const], flags: [] },
    { labels: null, flags: ['nsfw' as const] }
  ])('is never a mature app’s: %o', async (row) => {
    await withTestDb(async (db) => {
      await seed(db, { name: 'Tool' }, [{ name: 'Tool' }])
      await db.insert(catalogTable).values({
        bundleId: 'com.0',
        canonicalSourceId: 'one',
        sourceIds: ['one'],
        sourceCount: 1,
        name: 'Tool',
        kinds: ['ipa'],
        ...row
      })

      expect((await sources.bySlug(db, 'one'))?.iconUrl).toBeNull()
    })
  })

  it('is the same wherever a source is read', async () => {
    await withTestDb(async (db) => {
      const now = new Date('2026-10-18T12:00:00Z')
      await seed(db, { name: 'Tool Shop', appCount: 3, headerUrl: 'https://header', lastFetchedAt: now }, [
        { name: 'Tool' },
        { name: 'B' },
        { name: 'C' }
      ])
      await db.insert(catalogTable).values({
        bundleId: 'com.0',
        canonicalSourceId: 'one',
        sourceIds: ['one'],
        sourceCount: 1,
        name: 'Tool',
        subtitle: 'A line',
        kinds: ['ipa'],
        labels: [],
        latestDate: now,
        screenshots: [{ url: 'https://shot', width: 1170, height: 2532 }]
      })
      await db.insert(newsTable).values({
        sourceId: 'one',
        identifier: 'n',
        title: 'News',
        date: now,
        imageUrl: 'https://picture',
        appBundleId: 'com.0'
      })
      const scope = { kinds: ['ipa'] }
      const page = { limit: 5, offset: 0 }

      const read = {
        bySlug: await sources.bySlug(db, 'one'),
        byId: await sources.byId(db, 'one'),
        all: (await sources.all(db))[0],
        directory: (await sources.directory(db, page))[0],
        scopedDirectory: (await sources.directory(db, { ...page, kinds: ['ipa'] }))[0],
        top: (await sources.top(db, 5))[0],
        scopedTop: (await sources.top(db, 5, undefined, scope))[0],
        search: (await sources.search(db, 'tool', { limit: 5 })).rows[0],
        scopedSearch: (await sources.search(db, 'tool', { limit: 5, kinds: ['ipa'] })).rows[0],
        health: (await sources.withLastReached(db))[0]?.source,
        news: (await news.recent(db, 5, undefined, now))[0]?.source,
        story: (await news.bySlug(db, 'one', 'n'))?.source,
        feature: (await today.featureCandidates(db, { now }))[0]?.source,
        app: (await today.appCandidates(db, { now }))[0]?.source,
        spotlight: (await today.spotlightCandidates(db, {}))[0]?.source,
        picks: (await today.picksCandidates(db, { now }))[0]?.source,
        carrier: (await catalog.carriers(db, 'com.0'))[0]?.source
      }

      expect(Object.fromEntries(Object.entries(read).map(([name, source]) => [name, source?.iconUrl]))).toEqual(
        Object.fromEntries(Object.keys(read).map((name) => [name, icon(0)]))
      )
    })
  })

  it('is the same for a category’s sources', async () => {
    await withTestDb(async (db) => {
      await seed(db, { name: 'Tool Shop', appCount: 2 }, [{ name: 'Tool', category: 'utilities' }, { name: 'B' }])

      expect((await sources.top(db, 5, 'utilities'))[0]?.iconUrl).toBe(icon(0))
      expect((await sources.top(db, 5, 'utilities', { kinds: ['ipa'] }))[0]?.iconUrl).toBe(icon(0))
    })
  })
})
