/**
 * A catalogue-wide answer for the hub's page tests, and the seam that puts it in front of a page.
 *
 * The sibling of `catalog.ts`: that one stands in for `repository()` and answers about one source, this one for
 * `hub()` and answers across all of them. The rows come from `@altshelf/constants/test-support/catalog` so a page
 * test and a component story show the same apps.
 */
import type { Listing } from '@altshelf/constants/catalog'
import { CLIP, DELTA, DELTA_BETA, DOLPHIN, FRINGE, PROVENANCE, STIX } from '@altshelf/constants/test-support/catalog'
import type {
  CanonicalApp,
  CategoryCount,
  CategoryFront,
  CategoryScope,
  DirectoryPage,
  HealthReport,
  HubNewsItem,
  HubRepository,
  HubStory,
  SearchResult,
  Shelf,
  Stats,
  TodayFront
} from '@/data/hub-types'
import type { VersionView } from '@/data/types'

/** A catalogue's shelves on either side of games, or all of them, as the data layer answers them. */
const shelvesIn = (scope?: CategoryScope): readonly Shelf[] => {
  const isIn = (category: string | undefined): boolean =>
    scope === undefined || ('only' in scope ? category === scope.only : category !== scope.except)

  return SHELVES.filter(
    (shelf) => shelf.kind !== 'category' || (isIn(shelf.category) && (scope === undefined || 'except' in scope))
  ).map((shelf) => ({ ...shelf, listings: shelf.listings.filter((listing) => isIn(listing.app.category)) }))
}

/** An app with screenshots that is no game, for a hero on Apps. */
const UTM: Listing = {
  ...PROVENANCE,
  app: { ...PROVENANCE.app, bundleId: 'com.utmapp.UTM', name: 'UTM', category: 'utilities' }
}

const SHELVES: readonly Shelf[] = [
  { kind: 'featured', listings: [DELTA, PROVENANCE, CLIP, UTM] },
  { kind: 'recent', listings: [DELTA, CLIP] },
  { kind: 'popular', listings: [DOLPHIN, CLIP] },
  { kind: 'category', category: 'games', listings: [DELTA, DOLPHIN, DELTA_BETA] }
]

const CATEGORIES: readonly CategoryCount[] = [
  { id: 'games', count: 7 },
  { id: 'utilities', count: 6 },
  { id: 'lifestyle', count: 5 }
]

const DIRECTORY: DirectoryPage = { sources: [STIX], total: 1 }

export const CANONICAL: CanonicalApp = {
  listing: DELTA,
  category: 'games',
  description: 'An all-in-one emulator for classic consoles, with save states and controller support.',
  tint: 'oklch(0.6 0.2 20)',
  latest: { version: '1.7.1', date: '2026-09-01T00:00:00.000Z', size: 41_943_040, minOs: '15.0' },
  localized: {},
  screenshots: [],
  versionCount: 2,
  privacy: {},
  isEmulator: true,
  carriers: [
    {
      source: STIX,
      version: '1.7.1',
      canonical: true,
      labels: [],
      kinds: ['ipa'],
      installHref: `/sources/${STIX.slug}/apps/${DELTA.app.bundleId}`,
      feedUrl: 'https://stix.example/apps.json',
      hasPalApp: false,
      hasOtherApp: true,
      downloadUrl: 'https://cdn.example/delta-1.7.1.ipa',
      size: 41_943_040
    }
  ]
}

const VERSIONS: readonly VersionView[] = [
  { version: '1.7.1', date: '2026-09-01T00:00:00.000Z', size: 41_943_040 },
  { version: '1.7.0', date: '2026-08-01T00:00:00.000Z', size: 41_000_000 }
]

export const NEWS: readonly HubNewsItem[] = [
  {
    id: 'delta-1-7',
    title: 'Delta 1.7 adds Nintendo DS',
    caption: 'Two screens, one app.',
    date: '2026-09-02T00:00:00.000Z',
    bundleId: DELTA.app.bundleId,
    tint: 'oklch(0.5 0.15 250)',
    listing: DELTA,
    sourceSlug: STIX.slug,
    sourceName: STIX.name,
    source: STIX
  }
]

/** What a second source said, with no picture and about no app. */
/** An item as its own page reads it: first at its own source, as most are. */
export const storyFrom = (item: HubNewsItem): HubStory => ({
  ...item,
  original: { slug: item.sourceSlug, id: item.id }
})

export const OTHER_NEWS: HubNewsItem = {
  id: 'fringe-moves',
  title: 'Fringe Repo has moved',
  date: '2026-09-01T00:00:00.000Z',
  sourceSlug: FRINGE.slug,
  sourceName: FRINGE.name,
  source: FRINGE
}

const RESULTS: SearchResult = { listings: [DELTA], total: 1, nextOffset: null }

const STATS: Stats = {
  sources: 2,
  apps: 3,
  lastIndexedAt: '2026-09-03T00:00:00.000Z'
}

/** What a page reads when the test has not said otherwise. */
/** A category's page: Delta featured, Clip the most carried, STiX the source carrying most of it. */
export const GAMES_FRONT: CategoryFront = {
  category: 'games',
  total: 7,
  featured: [DELTA, PROVENANCE],
  popular: [CLIP, DELTA],
  sources: [STIX]
}

/** Another category's, for the pages that are not Games. */
export const UTILITIES_FRONT: CategoryFront = { ...GAMES_FRONT, category: 'utilities' }

/** Today with every card in it: the feature, the spotlight, another source's picks, and the shelves. */
export const TODAY: TodayFront = {
  day: '2026-09-03',
  feature: {
    item: { ...NEWS[0]!, imageUrl: 'https://raw.githubusercontent.com/example/altsource/main/news-delta.png' },
    listing: DELTA,
    getFrom: STIX.slug
  },
  spotlight: {
    source: STIX,
    headerUrl: 'https://cdn.example.invalid/header.png',
    tint: 'oklch(0.7 0.1 200)',
    line: 'Emulators and utilities',
    featured: [DELTA, CLIP, DOLPHIN]
  },
  app: UTM,
  picks: { source: FRINGE, listings: [DOLPHIN, DELTA_BETA, PROVENANCE], isOwnChoice: true },
  newAndUpdated: [DELTA, CLIP],
  popular: [DOLPHIN],
  topSources: [STIX, FRINGE],
  news: [...NEWS, OTHER_NEWS]
}

const HEALTH: HealthReport = {
  checkedAt: '2026-09-03T00:00:00.000Z',
  total: 2,
  working: 1,
  failing: [{ source: FRINGE, since: '2026-09-01T00:00:00.000Z', reason: 'slow' }]
}

const FULL: HubRepository = {
  today: () => Promise.resolve(TODAY),
  instant: () => Promise.resolve(new Date('2026-09-03T00:00:00.000Z')),
  shelves: (_store, scope) => Promise.resolve(shelvesIn(scope)),
  emulators: () => Promise.resolve([DELTA, DOLPHIN]),
  categoryFront: (category) =>
    Promise.resolve(category === 'games' ? GAMES_FRONT : category === 'utilities' ? UTILITIES_FRONT : null),
  categories: () => Promise.resolve(CATEGORIES),
  directory: () => Promise.resolve(DIRECTORY),
  directoryTotal: () => Promise.resolve(HEALTH.total),
  canonicalApp: (bundleId) => Promise.resolve(bundleId === DELTA.app.bundleId ? CANONICAL : null),
  versions: (bundleId) => Promise.resolve(bundleId === DELTA.app.bundleId ? VERSIONS : []),
  news: () => Promise.resolve(NEWS),
  story: (slug, id) => {
    const item = [...NEWS, OTHER_NEWS].find((entry) => entry.sourceSlug === slug && entry.id === id)
    return Promise.resolve(item === undefined ? null : storyFrom(item))
  },
  search: () => Promise.resolve(RESULTS),
  lastIndexedAt: () => Promise.resolve('2026-09-03T00:00:00.000Z'),
  appChanges: () => Promise.resolve([{ id: DELTA.app.bundleId, changed: '2026-09-01' }, { id: CLIP.app.bundleId }]),
  sourceIds: () => Promise.resolve({ 'stix.example/apps.json': STIX.slug }),
  sourceChanges: () => Promise.resolve([{ id: STIX.slug, changed: '2026-09-02' }, { id: FRINGE.slug }]),
  sourceNewsChanges: () => Promise.resolve([{ id: STIX.slug, changed: '2026-09-02' }]),
  storyChanges: () => Promise.resolve([{ slug: STIX.slug, id: 'delta-1-7', changed: '2026-09-02' }]),
  topSources: () => Promise.resolve([STIX, FRINGE]),
  stats: () => Promise.resolve(STATS),
  health: () => Promise.resolve(HEALTH)
}

let current: HubRepository = FULL

/** Stands in for `hub()`. A test file's `vi.mock` factory hands this over. */
export const currentHub = (): HubRepository => current

/** Narrows what the catalogue answers for one test. Reset by `resetHub`. */
export function stubHub(overrides: Partial<HubRepository>): void {
  current = { ...FULL, ...overrides }
}

export function resetHub(): void {
  current = FULL
}

/** An empty catalogue: nothing is indexed, which is what a fresh deployment looks like. */
export const EMPTY: Partial<HubRepository> = {
  today: () => Promise.resolve({ day: null, newAndUpdated: [], popular: [], topSources: [], news: [] }),
  instant: () => Promise.resolve(null),
  shelves: () => Promise.resolve([]),
  emulators: () => Promise.resolve([]),
  categoryFront: () => Promise.resolve(null),
  categories: () => Promise.resolve([]),
  directory: () => Promise.resolve({ sources: [], total: 0 }),
  directoryTotal: () => Promise.resolve(0),
  canonicalApp: () => Promise.resolve(null),
  versions: () => Promise.resolve([]),
  news: () => Promise.resolve([]),
  search: () => Promise.resolve({ listings: [], total: 0, nextOffset: null }),
  lastIndexedAt: () => Promise.resolve(null),
  appChanges: () => Promise.resolve([]),
  sourceIds: () => Promise.resolve({}),
  sourceChanges: () => Promise.resolve([]),
  topSources: () => Promise.resolve([]),
  stats: () => Promise.resolve({ sources: 0, apps: 0, lastIndexedAt: null }),
  health: () => Promise.resolve({ checkedAt: null, total: 0, working: 0, failing: [] })
}
