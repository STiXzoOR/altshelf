/**
 * Rows for the data-layer tests, and the two seams those tests replace.
 *
 * The database is a real Postgres through `@altshelf/db/test`, not a mock: the data layer's whole job is turning
 * rows into view types, and a mocked query would assert that the mock returns what the test told it to.
 *
 * `next/cache` is mocked, because `cacheTag` refuses to run outside a `use cache` scope and Vitest does not compile
 * the directive. Recording the calls is what lets a test hold spec §7.2's tag table, which is otherwise invisible
 * until a source updates and its page does not.
 */
import type { Db } from '@altshelf/db/database'
import { appsTable } from '@altshelf/db/schema/apps'
import { newsTable } from '@altshelf/db/schema/news'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { versionsTable } from '@altshelf/db/schema/versions'
import { type TestDatabase, withTestDb } from '@altshelf/db/test'

const SOURCE_ID = 'stix.example'
export const SLUG = 'stix'
export const BUNDLE_ID = 'com.rileytestut.Delta'

const recorded: string[] = []

/** Stands in for `cacheTag`. Exported so a test file's `vi.mock` factory can hand it over. */
export function record(...tags: string[]): void {
  recorded.push(...tags)
}

/** The tags one read declares. */
export async function tagsUsedBy(run: () => Promise<unknown>): Promise<string[]> {
  recorded.length = 0
  await run()
  return [...recorded]
}

let current: Db | undefined

/**
 * Stands in for `handle`. Lives here rather than in each test file because the database project shares its module
 * graph across files — one PGlite for the suite — so per-file state would be read by whichever file loaded first.
 */
export function currentDb(): Db {
  if (current === undefined) {
    throw new Error('no database is in scope; wrap the test in withCatalogDb')
  }
  return current
}

/** `withTestDb`, with the handle the data layer will reach for put in scope for the duration. */
export async function withCatalogDb<T>(run: (db: TestDatabase) => Promise<T>): Promise<T> {
  return withTestDb(async (db) => {
    current = db
    try {
      return await run(db)
    } finally {
      current = undefined
    }
  })
}

interface SeedSourceOptions {
  slug?: string
  blocked?: boolean
  name?: string | null
  status?: 'ok' | 'error' | 'never'
  consecutiveFailures?: number
  appCount?: number
  lastFetchedAt?: Date
}

export async function seedSource(db: TestDatabase, options: SeedSourceOptions = {}): Promise<void> {
  await db.insert(sourcesTable).values({
    id: SOURCE_ID,
    slug: options.slug ?? SLUG,
    url: `https://${SOURCE_ID}/apps.json`,
    trust: 'developer',
    flags: ['tweaked'],
    blocked: options.blocked ?? false,
    name: options.name === undefined ? 'STiX Apps' : options.name,
    subtitle: 'Apps by STiX',
    iconUrl: 'https://cdn.example.invalid/icon.png',
    website: 'https://example.invalid',
    tint: 'oklch(0.7 0.1 200)',
    featuredApps: [BUNDLE_ID],
    appCount: options.appCount ?? 1,
    status: options.status ?? 'ok',
    consecutiveFailures: options.consecutiveFailures ?? 0,
    lastFetchedAt: options.lastFetchedAt ?? null
  })
}

interface SeedAppOptions {
  bundleId?: string
  name?: string
  kinds?: string[]
  /** Which source lists it. The hub's reads need the same app carried by two sources. */
  sourceId?: string
}

export async function seedApp(db: TestDatabase, options: SeedAppOptions = {}): Promise<void> {
  await db.insert(appsTable).values({
    sourceId: options.sourceId ?? SOURCE_ID,
    bundleId: options.bundleId ?? BUNDLE_ID,
    name: options.name ?? 'Delta',
    subtitle: 'Classic games, one app',
    developer: 'Riley Testut',
    description: 'An all-in-one emulator.',
    iconUrl: 'https://cdn.example.invalid/delta.png',
    iconBlur: 'data:image/jpeg;base64,abc',
    category: 'games',
    tint: 'oklch(0.6 0.2 20)',
    kinds: options.kinds ?? ['ipa', 'nonsense'],
    beta: false,
    screenshots: [{ device: 'iphone', url: 'https://cdn.example.invalid/1.png', width: 100, height: 200 }],
    permissions: { entitlements: ['com.apple.developer.jit'], privacy: { NSCameraUsageDescription: 'To scan.' } }
  })
}

interface SeedVersionOptions {
  version: string
  position: number
  build?: string
  bundleId?: string
  date?: Date | null
  kind?: string | null
}

export async function seedVersion(db: TestDatabase, options: SeedVersionOptions): Promise<void> {
  await db.insert(versionsTable).values({
    sourceId: SOURCE_ID,
    bundleId: options.bundleId ?? BUNDLE_ID,
    version: options.version,
    build: options.build ?? '',
    position: options.position,
    date: options.date ?? new Date('2026-09-01T00:00:00.000Z'),
    size: 1024,
    minOs: '15.0',
    kind: options.kind === undefined ? 'ipa' : options.kind
  })
}

interface SeedNewsOptions {
  identifier: string
  title?: string | null
  date?: Date | null
}

export async function seedNews(db: TestDatabase, options: SeedNewsOptions): Promise<void> {
  await db.insert(newsTable).values({
    sourceId: SOURCE_ID,
    identifier: options.identifier,
    title: options.title === undefined ? options.identifier : options.title,
    caption: 'Something happened.',
    date: options.date === undefined ? new Date('2026-09-01T00:00:00.000Z') : options.date,
    imageUrl: 'https://cdn.example.invalid/news.png',
    url: 'https://example.invalid/news',
    appBundleId: BUNDLE_ID,
    tint: 'oklch(0.55 0.18 290)'
  })
}
