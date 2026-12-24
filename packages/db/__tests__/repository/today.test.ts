import { describe, expect, it } from 'vitest'
import type { StoreScope } from '../../src/repository/scope.ts'
import { type SpotlightCandidate, today } from '../../src/repository/today.ts'
import { type AppInsert, appsTable } from '../../src/schema/apps.ts'
import { type CatalogInsert, catalogTable } from '../../src/schema/catalog.ts'
import { type NewsInsert, newsTable } from '../../src/schema/news.ts'
import { type SourceInsert, sourcesTable } from '../../src/schema/sources.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'

/** The rules of redesign spec §7.6, over rows small enough to read. */
const NOW = new Date('2026-10-18T11:44:00Z')
const PAL = { kinds: ['pal'] } as const

const daysBefore = (days: number): Date => new Date(NOW.getTime() - days * 86_400_000)

const seedSource = async (db: TestDatabase, id: string, options: Partial<SourceInsert> = {}) =>
  db
    .insert(sourcesTable)
    .values({ id, slug: id, url: `https://${id}.example/apps.json`, trust: 'community', ...options })

const seedApp = async (
  db: TestDatabase,
  sourceId: string,
  bundleId: string,
  options: Partial<Omit<AppInsert, 'bundleId' | 'sourceId'>> = {}
) => db.insert(appsTable).values({ sourceId, bundleId, name: bundleId, kinds: ['ipa'], ...options })

const seedNews = async (
  db: TestDatabase,
  sourceId: string,
  identifier: string,
  date: Date | null,
  options: Partial<Omit<NewsInsert, 'date' | 'identifier' | 'sourceId'>> = {}
) =>
  db.insert(newsTable).values({
    sourceId,
    identifier,
    date,
    title: identifier,
    imageUrl: 'https://cdn.example.invalid/news.png',
    appBundleId: `com.${sourceId}`,
    ...options
  })

const seedRow = async (
  db: TestDatabase,
  bundleId: string,
  canonicalSourceId: string,
  options: Partial<Omit<CatalogInsert, 'bundleId' | 'canonicalSourceId'>> = {}
) =>
  db.insert(catalogTable).values({
    bundleId,
    canonicalSourceId,
    sourceIds: [canonicalSourceId],
    sourceCount: 1,
    name: bundleId,
    kinds: ['ipa'],
    ...options
  })

/** The five sources the rules tell apart, each with one app of its own. */
const seedFive = async (db: TestDatabase, options: Partial<SourceInsert> = {}) => {
  await seedSource(db, 'clean', options)
  await seedSource(db, 'tweaked', { ...options, flags: ['tweaked'] })
  await seedSource(db, 'mature', { ...options, flags: ['nsfw'] })
  await seedSource(db, 'declared', { ...options, feedNsfw: true })
  await seedSource(db, 'blocked', { ...options, blocked: true })
  for (const id of ['clean', 'tweaked', 'mature', 'declared', 'blocked']) {
    await seedApp(db, id, `com.${id}`)
  }
}

describe('today.featureCandidates', () => {
  const found = async (db: TestDatabase, scope?: StoreScope) =>
    (await today.featureCandidates(db, { now: NOW, ...(scope === undefined ? {} : { scope }) })).map(
      (candidate) => candidate.item.identifier
    )

  it('keeps an item with an image and an app the same source lists, dated in the last 30 days', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedRow(db, 'com.clean', 'clean', { category: 'games', labels: [] })
      await seedNews(db, 'clean', 'fresh', daysBefore(2))

      const candidates = await today.featureCandidates(db, { now: NOW })

      expect(candidates).toHaveLength(1)
      expect(candidates[0]?.item.identifier).toBe('fresh')
      expect(candidates[0]?.source.slug).toBe('clean')
      expect(candidates[0]?.app.bundleId).toBe('com.clean')
      // The category the hub decided, as every other read answers.
      expect(candidates[0]?.app.category).toBe('games')
    })
  })

  it('credits a story that a mirror repeats to the source that is vouched for, whatever their slugs', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'a-mirror', { trust: 'unverified', contentHash: 'abc' })
      await seedSource(db, 'store', { trust: 'unverified', contentHash: 'abc', origins: ['altstore-pal-trusted'] })
      for (const id of ['a-mirror', 'store']) {
        await seedApp(db, id, 'com.app')
        await seedNews(db, id, 'story', daysBefore(2), { appBundleId: 'com.app' })
      }

      const candidates = await today.featureCandidates(db, { now: NOW })

      expect(candidates.map((candidate) => candidate.source.slug)).toEqual(['store'])
    })
  })

  it('widens to 90 days only when nothing qualifies in 30', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedNews(db, 'clean', 'ancient', daysBefore(91))
      await seedNews(db, 'clean', 'old', daysBefore(45))
      expect(await found(db)).toEqual(['old'])

      await seedNews(db, 'clean', 'recent', daysBefore(10))
      expect(await found(db)).toEqual(['recent'])
    })
  })

  it('excludes an item dated after now, and an undated one', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedNews(db, 'clean', 'pinned', daysBefore(-1))
      await seedNews(db, 'clean', 'undated', null)

      expect(await found(db)).toEqual([])
    })
  })

  it('excludes an item without an image, and one naming an app the source does not list', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedNews(db, 'clean', 'bare', daysBefore(1), { imageUrl: null })
      await seedNews(db, 'clean', 'elsewhere', daysBefore(9), { appBundleId: 'com.tweaked' })
      await seedNews(db, 'clean', 'general', daysBefore(16), { appBundleId: null })

      expect(await found(db)).toEqual([])
    })
  })

  it('excludes mature sources, by flag and by the feed’s own word, but keeps tweaked ones', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      for (const id of ['tweaked', 'mature', 'declared']) {
        await seedNews(db, id, id, daysBefore(1))
      }

      expect(await found(db)).toEqual(['tweaked'])
    })
  })

  it('excludes a mature app its own source does not say is one, whether or not a run has labelled it', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedApp(db, 'clean', 'com.undecided')
      await seedRow(db, 'com.clean', 'mature', { labels: ['mature'] })
      await seedRow(db, 'com.undecided', 'clean', { labels: null, flags: ['nsfw'] })
      await seedNews(db, 'clean', 'decided', daysBefore(1))
      await seedNews(db, 'clean', 'undecided', daysBefore(9), { appBundleId: 'com.undecided' })

      expect(await found(db)).toEqual([])
    })
  })

  it('keeps an app only another carrier is flagged for, once a run has labelled it', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedRow(db, 'com.clean', 'clean', { labels: [], flags: ['nsfw'] })
      await seedNews(db, 'clean', 'fine', daysBefore(1))

      expect(await found(db)).toEqual(['fine'])
    })
  })

  it('keeps at most one item per source per 7-day bucket, the newest', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedNews(db, 'clean', 'three', daysBefore(3))
      await seedNews(db, 'clean', 'two', daysBefore(2))
      expect(await found(db)).toEqual(['two'])

      await seedNews(db, 'clean', 'nine', daysBefore(9))
      await seedNews(db, 'tweaked', 'other', daysBefore(4))
      expect(await found(db)).toEqual(['two', 'other', 'nine'])
    })
  })

  it('does not let a mature app take its source’s place for the week', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedApp(db, 'clean', 'com.adult')
      await seedRow(db, 'com.adult', 'mature', { labels: ['mature'] })
      await seedNews(db, 'clean', 'adult', daysBefore(1), { appBundleId: 'com.adult' })
      await seedNews(db, 'clean', 'fine', daysBefore(2))

      expect(await found(db)).toEqual(['fine'])
    })
  })

  it('takes an item a mirror repeats once, from the source the news credits', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'a-mirror', { trust: 'unverified' })
      await seedSource(db, 'b-mirror', { trust: 'unverified' })
      await seedSource(db, 'original', { trust: 'developer' })
      for (const id of ['a-mirror', 'b-mirror', 'original']) {
        await seedApp(db, id, `com.${id}`)
        await seedNews(db, id, `${id}-now`, daysBefore(1), { title: 'Out now' })
      }
      // The same title on another date, and another title on that date, are items of their own.
      await seedNews(db, 'b-mirror', 'b-older', daysBefore(9), { title: 'Out now' })
      await seedNews(db, 'a-mirror', 'a-other', daysBefore(9), { title: 'Another title' })

      expect((await found(db)).toSorted()).toEqual(['a-other', 'b-older', 'original-now'])
    })
  })

  it('credits the first by slug between two mirrors a reviewer trusts alike', async () => {
    await withTestDb(async (db) => {
      for (const id of ['bravo', 'alpha']) {
        await seedSource(db, id)
        await seedApp(db, id, `com.${id}`)
        await seedNews(db, id, id, daysBefore(1), { title: 'Out now' })
      }

      expect(await found(db)).toEqual(['alpha'])
    })
  })

  it('does not let a mature copy remove a clean one', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'adult', { trust: 'official', flags: ['nsfw'] })
      await seedSource(db, 'clean')
      for (const id of ['adult', 'clean']) {
        await seedApp(db, id, `com.${id}`)
        await seedNews(db, id, id, daysBefore(1), { title: 'Out now' })
      }

      expect(await found(db)).toEqual(['clean'])
    })
  })

  it('honours the store scope on the app', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedApp(db, 'clean', 'com.market', { kinds: ['pal'] })
      await seedNews(db, 'clean', 'archive', daysBefore(1))
      await seedNews(db, 'clean', 'market', daysBefore(2), { appBundleId: 'com.market' })

      expect(await found(db, PAL)).toEqual(['market'])
    })
  })

  it('drops blocked sources', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedNews(db, 'blocked', 'gone', daysBefore(1))

      expect(await found(db)).toEqual([])
    })
  })
})

describe('today.featureCandidates, where the source’s own copy says nothing of how it installs', () => {
  it('keeps the item when the catalogue has a copy the store can install, and hands that one over', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'clean')
      await seedApp(db, 'clean', 'com.clean', { kinds: [] })
      await seedNews(db, 'clean', 'story', daysBefore(1))
      expect(await today.featureCandidates(db, { now: NOW, scope: { kinds: ['ipa'] } })).toEqual([])

      await seedRow(db, 'com.clean', 'elsewhere', { kinds: ['ipa'] })
      const [candidate] = await today.featureCandidates(db, { now: NOW, scope: { kinds: ['ipa'] } })

      expect(candidate?.item.identifier).toBe('story')
      expect(candidate?.recommended?.canonicalSourceId).toBe('elsewhere')
      expect(await today.featureCandidates(db, { now: NOW, scope: PAL })).toEqual([])
    })
  })

  it('hands over nothing in place of a copy the store can install', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'clean')
      await seedApp(db, 'clean', 'com.clean')
      await seedRow(db, 'com.clean', 'elsewhere')
      await seedNews(db, 'clean', 'story', daysBefore(1))

      expect((await today.featureCandidates(db, { now: NOW, scope: { kinds: ['ipa'] } }))[0]?.recommended).toBeNull()
    })
  })
})

describe('today.appCandidates', () => {
  const LEADS = { subtitle: 'A line', labels: [], screenshots: [{ url: 'https://cdn.example.invalid/1.png' }] }
  const found = async (db: TestDatabase, scope?: StoreScope) =>
    (await today.appCandidates(db, { now: NOW, ...(scope === undefined ? {} : { scope }) })).map(
      (candidate) => candidate.row.bundleId
    )

  it('answers every app that may lead and has a line of its own, the newest first, with its source', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedRow(db, 'com.a', 'clean', { ...LEADS, latestDate: daysBefore(9) })
      await seedRow(db, 'com.b', 'tweaked', { ...LEADS, latestDate: daysBefore(2) })
      await seedRow(db, 'com.silent', 'clean', { ...LEADS, subtitle: null })
      await seedRow(db, 'com.bare', 'clean', { ...LEADS, screenshots: [] })
      await seedRow(db, 'com.warned', 'clean', { ...LEADS, labels: ['tweaked'] })
      await seedRow(db, 'com.night', 'mature', LEADS)
      await seedRow(db, 'com.gone', 'blocked', LEADS)

      expect(await found(db)).toEqual(['com.b', 'com.a'])
      expect((await today.appCandidates(db, { now: NOW }))[1]?.source.id).toBe('clean')
      expect(await found(db, PAL)).toEqual([])
    })
  })
})

describe('today.spotlightCandidates', () => {
  const HEADER = {
    headerUrl: 'https://cdn.example.invalid/header.png',
    iconUrl: 'https://cdn.example.invalid/icon.png'
  }
  const slugs = async (db: TestDatabase, scope?: StoreScope) =>
    (await today.spotlightCandidates(db, scope === undefined ? {} : { scope })).map(
      (candidate) => candidate.source.slug
    )

  it('requires a header image that differs from the icon', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'same', { headerUrl: HEADER.iconUrl, iconUrl: HEADER.iconUrl })
      await seedSource(db, 'none', { iconUrl: HEADER.iconUrl })
      await seedSource(db, 'iconless', { headerUrl: HEADER.headerUrl })
      await seedSource(db, 'both', HEADER)
      for (const id of ['same', 'none', 'iconless', 'both']) {
        await seedApp(db, id, `com.${id}`)
      }

      expect(await slugs(db)).toEqual(['both', 'iconless'])
    })
  })

  it('excludes mature and blocked sources, and keeps tweaked ones', async () => {
    await withTestDb(async (db) => {
      await seedFive(db, HEADER)

      expect(await slugs(db)).toEqual(['clean', 'tweaked'])
    })
  })

  const featured = async (db: TestDatabase, scope?: StoreScope) =>
    (await today.spotlightCandidates(db, scope === undefined ? {} : { scope }))[0]?.featured.map((app) => app.bundleId)

  it('carries the featured apps in feed order, the first five that resolve', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'clean', { ...HEADER, featuredApps: ['f', 'missing', 'b', 'f', 'e', 'a', 'd', 'c'] })
      for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) {
        await seedApp(db, 'clean', id)
      }

      expect(await featured(db)).toEqual(['f', 'b', 'e', 'a', 'd'])
    })
  })

  it('leaves out what stands on another card, and a source with nothing else', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'one', HEADER)
      await seedApp(db, 'one', 'com.one')
      await seedSource(db, 'two', HEADER)
      await seedApp(db, 'two', 'com.two')
      await seedApp(db, 'two', 'com.three')

      const candidates = await today.spotlightCandidates(db, { except: ['com.one', 'com.two'] })

      expect(candidates.map((candidate) => candidate.featured.map((app) => app.bundleId))).toEqual([['com.three']])
    })
  })

  it('takes one source of each name', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'a', { ...HEADER, name: 'Shop' })
      await seedSource(db, 'b', { ...HEADER, name: 'Shop', origins: ['sidestore-default'] })
      await seedApp(db, 'a', 'com.a')
      await seedApp(db, 'b', 'com.b')

      expect(await slugs(db)).toEqual(['b'])
    })
  })

  it('falls back to the source’s first five apps in feed order when it lists none', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'clean', HEADER)
      for (const id of ['z', 'y', 'x', 'w', 'v', 'u']) {
        await seedApp(db, 'clean', id)
      }

      expect(await featured(db)).toEqual(['z', 'y', 'x', 'w', 'v'])
    })
  })

  it('shows what the store can install, and drops a source with nothing for it', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'archives', HEADER)
      await seedApp(db, 'archives', 'com.archive')
      await seedSource(db, 'market', { ...HEADER, featuredApps: ['com.ipa'] })
      await seedApp(db, 'market', 'com.ipa')
      await seedApp(db, 'market', 'com.pal', { kinds: ['pal'] })

      expect(await slugs(db, PAL)).toEqual(['market'])
      expect(await featured(db, PAL)).toEqual(['com.pal'])
    })
  })

  it('never shows a mature app, whether or not a run has labelled it', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'clean', { ...HEADER, featuredApps: ['decided', 'undecided', 'fine'] })
      for (const id of ['decided', 'undecided', 'fine']) {
        await seedApp(db, 'clean', id)
      }
      await seedRow(db, 'decided', 'mature', { labels: ['mature'] })
      await seedRow(db, 'undecided', 'clean', { labels: null, flags: ['nsfw'] })

      expect(await featured(db)).toEqual(['fine'])
    })
  })

  it('answers by slug, whichever source is the most recently active', async () => {
    await withTestDb(async (db) => {
      for (const id of ['charlie', 'alpha', 'bravo']) {
        await seedSource(db, id, HEADER)
      }
      await seedApp(db, 'alpha', 'com.alpha', { latestDate: daysBefore(50) })
      await seedApp(db, 'bravo', 'com.bravo', { latestDate: daysBefore(5) })
      await seedApp(db, 'charlie', 'com.charlie', { latestDate: daysBefore(70) })
      await seedNews(db, 'charlie', 'newest', daysBefore(1))

      expect(await slugs(db)).toEqual(['alpha', 'bravo', 'charlie'])
    })
  })
})

describe('today.picksCandidates', () => {
  const read = (db: TestDatabase, options: Partial<Parameters<typeof today.picksCandidates>[1]> = {}) =>
    today.picksCandidates(db, { now: NOW, ...options })

  const seedPicks = async (db: TestDatabase, id: string, count: number, options: Partial<SourceInsert> = {}) => {
    const bundleIds = Array.from({ length: count }, (_, index) => `com.${id}.${index}`)
    await seedSource(db, id, { featuredApps: bundleIds, ...options })
    for (const bundleId of bundleIds) {
      await seedApp(db, id, bundleId)
    }
  }
  const slugs = async (db: TestDatabase, scope?: StoreScope) =>
    (await read(db, scope === undefined ? {} : { scope })).map((candidate) => candidate.source.slug)

  it('requires three or more featured apps that resolve', async () => {
    await withTestDb(async (db) => {
      await seedPicks(db, 'three', 3)
      await seedPicks(db, 'two', 2)
      await seedSource(db, 'ghosts', { featuredApps: ['com.ghost.a', 'com.ghost.b', 'com.ghosts'] })
      await seedApp(db, 'ghosts', 'com.ghosts')

      const candidates = await read(db)

      expect(candidates.map((candidate) => candidate.source.slug)).toEqual(['three'])
      expect(candidates[0]?.apps.map((app) => app.bundleId)).toEqual(['com.three.0', 'com.three.1', 'com.three.2'])
      expect(candidates[0]?.isOwnChoice).toBe(true)
    })
  })

  it('takes the five newest of a source that chose fewer than three, and says that it chose none of them', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'market', { featuredApps: ['com.old', 'com.older'] })
      const ages = { old: 400, older: 500, a: 5, b: 1, c: 9, d: 3, undated: null, typo: -400 }
      for (const [name, days] of Object.entries(ages)) {
        await seedApp(db, 'market', `com.${name}`, { latestDate: days === null ? null : daysBefore(days) })
      }

      const [candidate] = await read(db)

      expect(candidate?.apps.map((app) => app.bundleId)).toEqual(['com.b', 'com.d', 'com.a', 'com.c', 'com.old'])
      expect(candidate?.isOwnChoice).toBe(false)
    })
  })

  it('names an app and its beta once among the newest, by the finished one', async () => {
    await withTestDb(async (db) => {
      await seedSource(db, 'market')
      await seedApp(db, 'market', 'com.shop.beta', { name: 'Shop', beta: true, latestDate: daysBefore(1) })
      await seedApp(db, 'market', 'com.shop', { name: 'Shop', latestDate: daysBefore(4) })
      await seedApp(db, 'market', 'com.lab', { name: 'Lab', beta: true, latestDate: daysBefore(2) })
      await seedApp(db, 'market', 'com.clip', { name: 'Clip', latestDate: daysBefore(3) })

      const [candidate] = await read(db)

      expect(candidate?.apps.map((app) => app.bundleId)).toEqual(['com.lab', 'com.clip', 'com.shop'])
    })
  })

  it('leaves out what stands on another card, before it counts', async () => {
    await withTestDb(async (db) => {
      await seedPicks(db, 'four', 4)
      await seedPicks(db, 'three', 3)

      const candidates = await read(db, { except: ['com.four.1', 'com.three.0'] })

      expect(candidates.map((candidate) => candidate.source.slug)).toEqual(['four'])
      expect(candidates[0]?.apps.map((app) => app.bundleId)).toEqual(['com.four.0', 'com.four.2', 'com.four.3'])
    })
  })

  it('takes one source of each name: a store’s own, then a vouched-for one, then the one with more apps', async () => {
    await withTestDb(async (db) => {
      const LISTED = { origins: ['altstore-pal-trusted'] }
      await seedPicks(db, 'a-mirror', 3, { name: 'Shop', appCount: 9 })
      await seedPicks(db, 'b-listed', 3, { name: 'shop ', appCount: 5, ...LISTED })
      await seedPicks(db, 'c-own', 3, { name: 'Shop', appCount: 3, trust: 'official' })
      await seedPicks(db, 'd-few', 3, { name: 'Twins', appCount: 3 })
      await seedPicks(db, 'e-many', 3, { name: 'Twins', appCount: 4 })
      await seedPicks(db, 'f-nameless', 3)
      await seedPicks(db, 'g-nameless', 3)

      expect(await slugs(db)).toEqual(['c-own', 'e-many', 'f-nameless', 'g-nameless'])
    })
  })

  it('counts only what the store can install', async () => {
    await withTestDb(async (db) => {
      await seedPicks(db, 'archives', 3)
      await seedSource(db, 'market', { featuredApps: ['com.a', 'com.b', 'com.c', 'com.d'] })
      for (const id of ['com.a', 'com.b', 'com.c']) {
        await seedApp(db, 'market', id, { kinds: ['pal'] })
      }
      await seedApp(db, 'market', 'com.d')

      expect(await slugs(db, PAL)).toEqual(['market'])
      expect(await slugs(db)).toEqual(['archives', 'market'])
    })
  })

  it('excludes mature and blocked sources, and keeps tweaked ones', async () => {
    await withTestDb(async (db) => {
      await seedPicks(db, 'mature', 3, { flags: ['nsfw'] })
      await seedPicks(db, 'declared', 3, { feedNsfw: true })
      await seedPicks(db, 'blocked', 3, { blocked: true })
      await seedPicks(db, 'tweaked', 3, { flags: ['tweaked'] })

      expect(await slugs(db)).toEqual(['tweaked'])
    })
  })

  it('does not count a mature app, whether or not a run has labelled it', async () => {
    await withTestDb(async (db) => {
      await seedPicks(db, 'decided', 3)
      await seedRow(db, 'com.decided.0', 'mature', { labels: ['mature'] })
      await seedPicks(db, 'undecided', 3)
      await seedRow(db, 'com.undecided.0', 'undecided', { labels: null, flags: ['nsfw'] })

      expect(await slugs(db)).toEqual([])
    })
  })
})

describe('a source that is not answering', () => {
  const seedOn = async (db: TestDatabase, id: string, options: Partial<SourceInsert>) => {
    const bundleIds = ['one', 'two', 'three'].map((name) => `com.${id}.${name}`)
    await seedSource(db, id, {
      headerUrl: 'https://cdn.example.invalid/header.png',
      featuredApps: bundleIds,
      ...options
    })
    for (const bundleId of bundleIds) {
      await seedApp(db, id, bundleId)
    }
    await seedNews(db, id, id, daysBefore(1), { appBundleId: `com.${id}.one` })
  }

  it('is on neither card that invites a reader to add it, from its first failure, and its news still is', async () => {
    await withTestDb(async (db) => {
      await seedOn(db, 'failing', { status: 'error', consecutiveFailures: 1 })
      await seedOn(db, 'working', { status: 'ok' })
      await seedOn(db, 'unasked', { status: 'never' })
      const slugsOf = (candidates: readonly Pick<SpotlightCandidate, 'source'>[]) =>
        candidates.map((candidate) => candidate.source.slug).toSorted()

      expect(slugsOf(await today.spotlightCandidates(db, {}))).toEqual(['unasked', 'working'])
      expect(slugsOf(await today.picksCandidates(db, { now: NOW }))).toEqual(['unasked', 'working'])
      expect(slugsOf(await today.featureCandidates(db, { now: NOW }))).toEqual(['failing', 'unasked', 'working'])
    })
  })
})

/**
 * An upgrade forgets every feed's hash and keeps the date it last changed, so `feedNsfw` is the column's default until
 * the feed is read again (`snapshot/upgrade.ts`). A feed that keeps failing stays that way.
 */
describe('a source whose feed has not been read since an upgrade', () => {
  const UNREAD = { contentHash: null, lastChangedAt: daysBefore(20), trust: 'unverified' } as const

  const cardsWith = async (options: Partial<SourceInsert>) =>
    withTestDb(async (db) => {
      const bundleIds = ['com.one', 'com.two', 'com.three']
      await seedSource(db, 'one', {
        headerUrl: 'https://cdn.example.invalid/header.png',
        featuredApps: bundleIds,
        ...options
      })
      for (const bundleId of bundleIds) {
        await seedApp(db, 'one', bundleId)
      }
      await seedNews(db, 'one', 'fresh', daysBefore(1), { appBundleId: 'com.one' })

      return {
        feature: (await today.featureCandidates(db, { now: NOW })).length,
        spotlight: (await today.spotlightCandidates(db, {})).length,
        picks: (await today.picksCandidates(db, { now: NOW })).length
      }
    })

  it('is on none of the cards when no reviewer has said anything about it', async () => {
    expect(await cardsWith(UNREAD)).toEqual({ feature: 0, spotlight: 0, picks: 0 })
  })

  it('is on every card when a reviewer flagged it tweaked, and could have flagged it mature', async () => {
    expect(await cardsWith({ ...UNREAD, flags: ['tweaked'] })).toEqual({ feature: 1, spotlight: 1, picks: 1 })
  })

  it('is on every card when a reviewer trusts it', async () => {
    expect(await cardsWith({ ...UNREAD, trust: 'official' })).toEqual({ feature: 1, spotlight: 1, picks: 1 })
  })

  it('is on every card once it has been read', async () => {
    expect(await cardsWith({ ...UNREAD, contentHash: 'abc' })).toEqual({ feature: 1, spotlight: 1, picks: 1 })
  })
})

describe('today.newAndUpdated', () => {
  const found = async (db: TestDatabase, limit = 10, scope?: StoreScope) =>
    (await today.newAndUpdated(db, { now: NOW, limit, ...(scope === undefined ? {} : { scope }) })).map(
      (row) => row.bundleId
    )

  it('answers the newest first, at most one per canonical source', async () => {
    await withTestDb(async (db) => {
      for (const id of ['a', 'b', 'c']) {
        await seedSource(db, id)
      }
      // Twelve rows, the newest first: a, b, c, a, b, c, and so on.
      for (let index = 0; index < 12; index += 1) {
        const source = ['a', 'b', 'c'][index % 3] ?? 'a'
        await seedRow(db, `com.${source}.${index}`, source, { latestDate: daysBefore(index) })
      }

      expect(await found(db)).toEqual(['com.a.0', 'com.b.1', 'com.c.2'])
      expect(await found(db, 2)).toEqual(['com.a.0', 'com.b.1'])
    })
  })

  it('keeps tweaked and mature rows, because labels and the blur handle them', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedRow(db, 'com.tweaked', 'tweaked', { latestDate: daysBefore(1), labels: ['tweaked'] })
      await seedRow(db, 'com.mature', 'mature', { latestDate: daysBefore(2), labels: ['mature'] })

      expect(await found(db)).toEqual(['com.tweaked', 'com.mature'])
    })
  })

  it('leaves out an app no feed dated, and one whose source is blocked', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedRow(db, 'com.clean', 'clean')
      await seedRow(db, 'com.blocked', 'blocked', { latestDate: daysBefore(1) })

      expect(await found(db)).toEqual([])
    })
  })

  it('leaves out a version dated more than a day ahead, so its source’s real newest takes the place', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedRow(db, 'com.typo', 'clean', { latestDate: new Date('2050-01-01T00:00:00Z') })
      await seedRow(db, 'com.real', 'clean', { latestDate: daysBefore(3) })
      // A feed gives a date and no time, so tomorrow's is one its publisher may already be living in.
      await seedRow(db, 'com.tomorrow', 'tweaked', { latestDate: daysBefore(-1) })

      expect(await found(db)).toEqual(['com.tomorrow', 'com.real'])
    })
  })

  it('has no limit before the first index run, when there is nothing to measure from', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedRow(db, 'com.ahead', 'clean', { latestDate: new Date('2050-01-01T00:00:00Z') })

      const rows = await today.newAndUpdated(db, { now: null, limit: 10 })

      expect(rows.map((row) => row.bundleId)).toEqual(['com.ahead'])
    })
  })

  it('takes each source’s newest the store can install', async () => {
    await withTestDb(async (db) => {
      await seedFive(db)
      await seedRow(db, 'com.archive', 'clean', { latestDate: daysBefore(1) })
      await seedRow(db, 'com.market', 'clean', { latestDate: daysBefore(2), kinds: ['pal'] })

      expect(await found(db, 10, PAL)).toEqual(['com.market'])
    })
  })
})
