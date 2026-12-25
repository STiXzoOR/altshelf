import { afterEach, describe, expect, it, vi } from 'vitest'
import { CLIP, DELTA, DELTA_BETA, DOLPHIN, PROVENANCE, STIX } from '@altshelf/constants/test-support/catalog'
import { CATEGORIES } from '@altshelf/core/categories'
import type { HubRepository, SearchQuery } from '@/data/hub-types'
import german from '@/messages/de.json' with { type: 'json' }
import { categoryKey } from '@/modules/hub/categories'
import {
  aboutCard,
  appCard,
  appsCard,
  catalogueCard,
  categoryCard,
  emulatorsCard,
  gamesCard,
  guideCard,
  homeCard,
  newsCard,
  searchCard,
  sourceAppCard,
  sourceAppsCard,
  sourceCard,
  sourceNewsCard,
  sourcesCard,
  statusCard,
  storyCard
} from '@/modules/hub/og-subjects'
import { APP, BUNDLE_ID, resetCatalog, SLUG, SOURCE, stubCatalog } from '../../helpers/catalog.ts'
import { CANONICAL, EMPTY, GAMES_FRONT, resetHub, stubHub } from '../../helpers/hub.ts'
import { resetShare, withhold } from '../../helpers/share.ts'

vi.mock('@/data/hub', async () => ({ hub: (await import('../../helpers/hub.ts')).currentHub }))
vi.mock('@/data/repository', async () => ({
  repository: (await import('../../helpers/catalog.ts')).currentRepository
}))
vi.mock('@/data/share', async () => ({ share: (await import('../../helpers/share.ts')).currentShare }))

afterEach(() => {
  resetHub()
  resetCatalog()
  resetShare()
})

const LOCALE = 'en-GB'

const MATURE = { ...DELTA, app: { ...DELTA.app, labels: ['mature' as const], sensitive: true } }
const TOOL = { ...PROVENANCE, app: { ...PROVENANCE.app, name: 'Tool', category: 'utilities' } }
const icon = { name: 'Delta', url: DELTA.app.iconUrl }

/** Everything a card would draw a picture from. */
const urlsIn = (card: unknown): string[] => JSON.stringify(card).match(/https?:[^"]+/g) ?? []

describe('the site’s own pages', () => {
  it('Today says what AltShelf is, and how much of it there is', async () => {
    expect(await homeCard(LOCALE)).toEqual({
      shape: 'page',
      title: 'Every AltStore source, on one shelf.',
      line: '3 apps from 2 sources'
    })
  })

  it('Today, before anything is indexed, claims no numbers', async () => {
    stubHub(EMPTY)
    expect(await homeCard(LOCALE)).toEqual({
      shape: 'page',
      title: 'Every AltStore source, on one shelf.',
      line: 'Every app across every source AltShelf indexes.'
    })
  })

  it('News, About, the guide and Source health are a title and a line', async () => {
    expect(await newsCard(LOCALE)).toMatchObject({ shape: 'page', title: 'News' })
    expect(await aboutCard(LOCALE)).toMatchObject({ shape: 'page', title: 'About AltShelf' })
    expect(await guideCard(LOCALE)).toMatchObject({ shape: 'page', title: 'How installing works' })
    expect(await searchCard(LOCALE)).toMatchObject({ shape: 'page', title: 'Search' })
    expect(await statusCard(LOCALE)).toMatchObject({ shape: 'page', title: 'Source health' })
  })

  it('a story is its title and who published it', async () => {
    expect(await storyCard(LOCALE, 'stix', 'delta-1-7')).toMatchObject({
      shape: 'page',
      title: 'Delta 1.7 adds Nintendo DS',
      nameless: 'News',
      line: { name: 'STiX Apps', words: 'From STiX Apps', nameless: 'From this source' }
    })
    expect(await storyCard(LOCALE, 'stix', 'nothing')).toBeNull()
  })

  it('Apps is the most carried ones, and how many there are', async () => {
    stubHub({ shelves: () => Promise.resolve([{ kind: 'popular', listings: [DELTA, PROVENANCE] }]) })
    expect(await appsCard(LOCALE)).toEqual({
      shape: 'list',
      title: 'Apps',
      count: '3 apps',
      icons: [icon, { name: 'Provenance', url: PROVENANCE.app.iconUrl }]
    })
  })

  it('the whole catalogue is the most carried, games among them, and how many there are', async () => {
    const shelves = vi.fn<HubRepository['shelves']>(() =>
      Promise.resolve([{ kind: 'popular', listings: [DELTA, PROVENANCE] }])
    )
    stubHub({ shelves })
    expect(await catalogueCard(LOCALE)).toEqual({
      shape: 'list',
      title: 'Apps and games',
      count: '3 apps',
      icons: [icon, { name: 'Provenance', url: PROVENANCE.app.iconUrl }]
    })
    expect(shelves).toHaveBeenCalledWith('all')
  })

  it('Games is the most carried of them, and how many there are', async () => {
    expect(await gamesCard(LOCALE)).toEqual({ shape: 'list', title: 'Games', count: '7 apps', icons: [icon] })
    expect(await gamesCard('de')).toMatchObject({ title: 'Spiele', count: '7 Apps' })
  })

  it('Emulators is every one of them', async () => {
    expect(await emulatorsCard(LOCALE)).toEqual({ shape: 'list', title: 'Emulators', count: '2 apps', icons: [icon] })
    expect(await emulatorsCard('de')).toMatchObject({ title: 'Emulatoren' })
  })

  it('Games has a card before there is a game, because it has a page', async () => {
    stubHub(EMPTY)
    expect(await gamesCard(LOCALE)).toMatchObject({ shape: 'list', title: 'Games', count: 'No apps', icons: [] })
  })

  it('Apps leaves games to Games', async () => {
    const shelves = vi.fn<HubRepository['shelves']>(() => Promise.resolve([]))
    stubHub({ shelves })
    expect(await appsCard(LOCALE)).toMatchObject({ icons: [] })
    expect(shelves).toHaveBeenCalledWith('all', { except: 'games' })
  })

  it('the directory is its top sources, and how many there are', async () => {
    const url = 'https://raw.githubusercontent.com/example/altsource/main/icon.png'
    stubHub({ topSources: () => Promise.resolve([{ ...STIX, iconUrl: url }]) })
    expect(await sourcesCard(LOCALE)).toEqual({
      shape: 'list',
      title: 'Sources',
      count: '2 sources',
      icons: [{ name: STIX.name, url }]
    })
  })
})

describe('the words of a card', () => {
  it('are German at a German address, except for the publisher’s own', async () => {
    expect(await homeCard('de')).toMatchObject({
      title: 'Alle AltStore-Quellen in einem Regal.',
      line: '3 Apps aus 2 Quellen'
    })
    expect(await newsCard('de')).toMatchObject({
      title: 'Neuigkeiten',
      line: 'Was die von AltShelf indexierten Quellen angekündigt haben, das Neueste zuerst.'
    })
    expect(await aboutCard('de')).toMatchObject({
      title: 'Über AltShelf',
      line: expect.stringMatching(/^AltShelf ist/)
    })
    expect(await guideCard('de')).toMatchObject({ title: 'So wird installiert' })
    expect(await statusCard('de')).toMatchObject({ title: 'Zustand der Quellen' })
    expect(await appsCard('de')).toMatchObject({ title: 'Apps', count: '3 Apps' })
    expect(await sourcesCard('de')).toMatchObject({ title: 'Quellen', count: '2 Quellen' })
    expect(await categoryCard('de', 'games')).toMatchObject({ title: 'Spiele', count: '7 Apps' })
    expect(await sourceCard('de', SLUG)).toMatchObject({
      name: SOURCE.name,
      nameless: 'Eine Quelle auf AltShelf',
      trust: 'Entwickler · 42 Apps'
    })
    expect(await sourceAppsCard('de', SLUG)).toMatchObject({ title: SOURCE.name, count: '42 Apps' })
    expect(await sourceNewsCard('de', SLUG)).toMatchObject({
      title: 'Neuigkeiten',
      line: {
        words: `Was ${SOURCE.name} angekündigt hat, das Neueste zuerst.`,
        nameless: 'Was diese Quelle angekündigt hat, das Neueste zuerst.'
      }
    })
    expect(await appCard('de', BUNDLE_ID)).toMatchObject({
      nameless: 'Eine App auf AltShelf',
      subtitle: 'Classic games, one app',
      category: 'Spiele'
    })
    expect(await appCard('de', BUNDLE_ID, 'versions')).toMatchObject({ subtitle: 'Versionsverlauf' })
    withhold(BUNDLE_ID)
    expect(await appCard('de', BUNDLE_ID)).toMatchObject({ line: 'Verfügbar in 1 Quelle' })
  })

  it('are German where there is nothing to count, and for every category', async () => {
    stubHub(EMPTY)
    expect(await homeCard('de')).toMatchObject({ line: 'Alle Apps aus allen Quellen, die AltShelf indexiert.' })
    for (const category of CATEGORIES) {
      expect(german.app, category).toHaveProperty(categoryKey(category))
    }
  })
})

describe('the icons on a shelf', () => {
  const shelf = async (...listings: (typeof DELTA)[]) => {
    stubHub({
      shelves: () => Promise.resolve([{ kind: 'popular', listings }]),
      search: () => Promise.resolve({ listings: [], total: 0, nextOffset: null })
    })
    const card = await appsCard(LOCALE)
    return card.shape === 'list' ? card.icons.map((entry) => entry.name) : []
  }

  it('are ones that can be fetched, because a row of letters says nothing', async () => {
    expect(await shelf(CLIP, DOLPHIN, DELTA)).toEqual(['Delta'])
  })

  it('go on with the newest where too few of the most carried have one', async () => {
    const asked: SearchQuery[] = []
    stubHub({
      shelves: () => Promise.resolve([{ kind: 'popular', listings: [CLIP] }]),
      categoryFront: () => Promise.resolve({ ...GAMES_FRONT, popular: [CLIP] }),
      search: (query) => {
        asked.push(query)
        const listings = query.category === undefined ? [DELTA, TOOL] : [DELTA, PROVENANCE]
        return Promise.resolve({ listings, total: 2, nextOffset: null })
      }
    })

    // Delta is a game, and Apps leaves games to Games.
    expect(await appsCard(LOCALE)).toMatchObject({ icons: [{ name: 'Tool' }] })
    expect(await categoryCard(LOCALE, 'games')).toMatchObject({ icons: [{ name: 'Delta' }, { name: 'Provenance' }] })
    expect(asked).toMatchObject([
      { q: '', sort: 'recent' },
      { q: '', sort: 'recent', category: 'games' }
    ])
  })

  it('show one picture once, whoever else uses it', async () => {
    expect(await shelf(DELTA, DELTA_BETA)).toEqual(['Delta'])
  })

  it('leave out what is mature, and what may not be shown', async () => {
    expect(await shelf(MATURE, PROVENANCE)).toEqual(['Provenance'])
    withhold(PROVENANCE.app.bundleId)
    expect(await shelf(DELTA, PROVENANCE)).toEqual(['Delta'])
  })
})

describe('a category', () => {
  it('is its name, its most carried apps and how many there are', async () => {
    stubHub({ categoryFront: () => Promise.resolve({ ...GAMES_FRONT, popular: [CLIP, DELTA] }) })
    expect(await categoryCard(LOCALE, 'games')).toEqual({
      shape: 'list',
      title: 'Games',
      count: '7 apps',
      icons: [icon]
    })
  })

  it('is nothing for a word somebody typed, or one with nothing in it', async () => {
    expect(await categoryCard(LOCALE, 'nonsense')).toBeNull()
    expect(await categoryCard(LOCALE, 'social')).toBeNull()
  })
})

describe('an app', () => {
  it('is its icon, its words, its category and the source it is recommended from', async () => {
    expect(await appCard(LOCALE, BUNDLE_ID)).toEqual({
      shape: 'app',
      icon,
      name: 'Delta',
      nameless: 'An app on AltShelf',
      subtitle: 'Classic games, one app',
      source: STIX.name,
      category: 'Games',
      tint: 'oklch(0.6 0.2 20)'
    })
  })

  it('names no category for one filed under Other', async () => {
    const listing = { ...DELTA, app: { ...DELTA.app, category: 'other' } }
    stubHub({ canonicalApp: () => Promise.resolve({ ...CANONICAL, listing }) })
    expect(await appCard(LOCALE, BUNDLE_ID)).not.toHaveProperty('category')
  })

  it('says it is the version history when it is', async () => {
    expect(await appCard(LOCALE, BUNDLE_ID, 'versions')).toMatchObject({ name: 'Delta', subtitle: 'Version History' })
    expect(await sourceAppCard(LOCALE, SLUG, BUNDLE_ID, 'versions')).toMatchObject({ subtitle: 'Version History' })
  })

  it('that is mature is a page: its name and one line, with no artwork', async () => {
    stubHub({ canonicalApp: () => Promise.resolve({ ...CANONICAL, listing: MATURE }) })
    const card = await appCard(LOCALE, BUNDLE_ID)

    expect(card).toEqual({
      shape: 'page',
      title: 'Delta',
      nameless: 'An app on AltShelf',
      line: 'Available from 1 source'
    })
    expect(urlsIn(card)).toEqual([])
  })

  it('that may not be shown is one too', async () => {
    withhold(BUNDLE_ID)
    expect(await appCard(LOCALE, BUNDLE_ID)).toMatchObject({ shape: 'page', title: 'Delta' })
    expect(await sourceAppCard(LOCALE, SLUG, BUNDLE_ID)).toMatchObject({
      shape: 'page',
      title: 'Delta',
      nameless: 'An app on AltShelf',
      line: SOURCE.name
    })
  })

  it('in one source is that source’s copy', async () => {
    expect(await sourceAppCard(LOCALE, SLUG, BUNDLE_ID)).toMatchObject({
      shape: 'app',
      name: 'Delta',
      source: SOURCE.name
    })
  })

  it('in a source whose artwork may not be shown has none either, whatever the catalogue says of the app', async () => {
    withhold(SLUG)
    expect(await sourceAppCard(LOCALE, SLUG, BUNDLE_ID)).toMatchObject({ shape: 'page' })
  })

  it('that is mature in one source is a page there', async () => {
    stubCatalog({ app: () => Promise.resolve({ ...APP, listing: MATURE }) })
    expect(await sourceAppCard(LOCALE, SLUG, BUNDLE_ID)).toMatchObject({ shape: 'page' })
  })

  it('nobody carries is nothing', async () => {
    expect(await appCard(LOCALE, 'com.example.nobody')).toBeNull()
    expect(await sourceAppCard(LOCALE, SLUG, 'com.example.nobody')).toBeNull()
    expect(await sourceAppCard(LOCALE, 'nobody', BUNDLE_ID)).toBeNull()
  })
})

describe('a source', () => {
  it('is its icon, its trust and the apps it puts first', async () => {
    stubCatalog({
      source: () => Promise.resolve({ ...SOURCE, appCount: 12, featuredApps: [PROVENANCE.app.bundleId] }),
      listings: () => Promise.resolve([DELTA, PROVENANCE])
    })
    expect(await sourceCard(LOCALE, SLUG)).toEqual({
      shape: 'source',
      icon: { name: SOURCE.name, ...(SOURCE.iconUrl === undefined ? {} : { url: SOURCE.iconUrl }) },
      name: SOURCE.name,
      nameless: 'A source on AltShelf',
      trust: 'Developer · 12 apps',
      icons: [{ name: 'Provenance', url: PROVENANCE.app.iconUrl }, icon],
      tint: 'oklch(0.7 0.1 200)'
    })
  })

  it('has a list of its apps under its own name', async () => {
    expect(await sourceAppsCard(LOCALE, SLUG)).toMatchObject({
      shape: 'list',
      title: SOURCE.name,
      nameless: 'A source on AltShelf',
      icons: [icon],
      tint: 'oklch(0.7 0.1 200)'
    })
  })

  it('has a page for its news', async () => {
    expect(await sourceNewsCard(LOCALE, SLUG)).toEqual({
      shape: 'page',
      title: 'News',
      line: {
        name: SOURCE.name,
        words: `What ${SOURCE.name} has announced, newest first.`,
        nameless: 'What this source has announced, newest first.'
      },
      tint: 'oklch(0.7 0.1 200)'
    })
  })

  it('that may not be shown has no artwork on any of its cards', async () => {
    withhold(SLUG)
    const cards = [
      await sourceCard(LOCALE, SLUG),
      await sourceAppsCard(LOCALE, SLUG),
      await sourceNewsCard(LOCALE, SLUG)
    ]

    expect(cards.flatMap((card) => urlsIn(card))).toEqual([])
    expect(cards[0]).toMatchObject({ shape: 'page', title: SOURCE.name, nameless: 'A source on AltShelf' })
    expect(cards[1]).toMatchObject({ shape: 'page', title: SOURCE.name, nameless: 'A source on AltShelf' })
  })

  it('nobody has is nothing', async () => {
    for (const card of [sourceCard, sourceAppsCard, sourceNewsCard]) {
      expect(await card(LOCALE, 'nobody')).toBeNull()
    }
  })
})
