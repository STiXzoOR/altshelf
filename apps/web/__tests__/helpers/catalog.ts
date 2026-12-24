/**
 * A catalogue for the page tests, and the seam that puts it in front of a page.
 *
 * The pages are the reason the repository interface exists: a page that built its own query would need a database
 * to render at all. So the tests replace the seam rather than the database, which is the same thing the second
 * implementation would do.
 *
 * The rows themselves come from `@altshelf/constants/test-support/catalog`, so a page test and a component story
 * show the same app and a reviewer comparing them is comparing the page.
 */
import type { Listing } from '@altshelf/constants/catalog'
import { CLIP, DELTA, DOLPHIN, STIX } from '@altshelf/constants/test-support/catalog'
import type { CatalogRepository } from '@/data/repository'
import type { AppDetail, NewsItem, SourceDetail, VersionView } from '@/data/types'

export const SLUG = STIX.slug
export const BUNDLE_ID = DELTA.app.bundleId

export const SOURCE: SourceDetail = {
  ...STIX,
  subtitle: 'Apps by STiX',
  description: 'A small source of emulators and utilities, kept current.',
  tint: 'oklch(0.7 0.1 200)',
  featuredApps: [BUNDLE_ID],
  feedUrl: 'https://stix.example/apps.json',
  hasPalApp: false,
  hasOtherApp: false,
  sensitive: false,
  isSilent: false,
  lastIndexedAt: '2026-09-03T00:00:00.000Z',
  lastChangedAt: '2026-08-21T00:00:00.000Z'
}

const LISTINGS: readonly Listing[] = [DELTA, CLIP, DOLPHIN]

const LATEST: VersionView = {
  version: '1.7.1',
  date: '2026-09-01T00:00:00.000Z',
  notes: 'Nintendo DS support, and a control layout you can move.',
  size: 41_943_040,
  minOs: '15.0',
  kind: 'ipa'
}

const VERSIONS: readonly VersionView[] = [
  LATEST,
  { version: '1.7.0', build: '1701', date: '2026-08-01T00:00:00.000Z', size: 41_000_000, kind: 'ipa' },
  { version: '1.6.2', date: '2026-05-14T00:00:00.000Z' }
]

export const APP: AppDetail = {
  localized: {},
  listing: DELTA,
  description: 'An all-in-one emulator for classic consoles, with save states and controller support.',
  tint: 'oklch(0.6 0.2 20)',
  beta: false,
  latest: LATEST,
  versionCount: 3,
  isEmulator: false,
  screenshots: DELTA.app.screenshots ?? [],
  privacy: { NSCameraUsageDescription: 'To scan a controller pairing code.' }
}

const NEWS_ITEMS: readonly NewsItem[] = [
  {
    id: 'delta-1-7',
    title: 'Delta 1.7 brings Nintendo DS support',
    caption: 'Two screens, one app, and a control layout you can move where you like.',
    date: '2026-09-02T00:00:00.000Z',
    url: 'https://example.invalid/news/delta-1-7',
    imageUrl: 'https://raw.githubusercontent.com/example/altsource/main/news-delta.png',
    bundleId: BUNDLE_ID,
    tint: 'oklch(0.5 0.15 250)'
  },
  { id: 'pal-open', title: 'AltStore PAL is open in France', date: '2026-08-28T00:00:00.000Z' }
]

/** When the catalogue was last indexed, which is a page's now (ADR 0048). */
const INSTANT = new Date('2026-09-03T00:00:00.000Z')

/** What a page reads when the test has not said otherwise. */
const FULL: CatalogRepository = {
  instant: () => Promise.resolve(INSTANT),
  source: (slug) => Promise.resolve(slug === SLUG ? SOURCE : null),
  listings: (slug) => Promise.resolve(slug === SLUG ? LISTINGS : []),
  app: (slug, bundleId) => Promise.resolve(slug === SLUG && bundleId === BUNDLE_ID ? APP : null),
  versions: (slug, bundleId) => Promise.resolve(slug === SLUG && bundleId === BUNDLE_ID ? VERSIONS : []),
  news: (slug) => Promise.resolve(slug === SLUG ? NEWS_ITEMS : [])
}

let current: CatalogRepository = FULL

/** Stands in for `repository()`. A test file's `vi.mock` factory hands this over. */
export const currentRepository = (): CatalogRepository => current

/** Narrows what the catalogue answers for one test. Reset by `resetCatalog`. */
export function stubCatalog(overrides: Partial<CatalogRepository>): void {
  current = { ...FULL, ...overrides }
}

export function resetCatalog(): void {
  current = FULL
}

/** An empty catalogue: every slug is absent, which is what makes a page call `notFound`. */
export const NOTHING: Partial<CatalogRepository> = {
  instant: () => Promise.resolve(null),
  source: () => Promise.resolve(null),
  listings: () => Promise.resolve([]),
  app: () => Promise.resolve(null),
  versions: () => Promise.resolve([]),
  news: () => Promise.resolve([])
}

/**
 * Asserts a page answered 404.
 *
 * `notFound()` throws a framework signal rather than returning, and the digest is how Next tells its own control
 * flow apart from a real error. Asserting on it rather than on "it threw" is what keeps a page that throws for a
 * genuine reason from passing this.
 */
export async function expectNotFound(render: () => Promise<unknown>): Promise<void> {
  let thrown: unknown
  try {
    await render()
  } catch (error) {
    thrown = error
  }

  const digest = thrown instanceof Error && 'digest' in thrown ? String(thrown.digest) : ''
  if (!digest.includes('404')) {
    throw new Error(`expected the page to answer 404, got ${thrown === undefined ? 'no error' : String(thrown)}`)
  }
}
