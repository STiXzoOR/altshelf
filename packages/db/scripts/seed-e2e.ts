/**
 * The catalogue the end-to-end suite renders.
 *
 * Rows rather than view types, because the point is to exercise the whole path — the database, the repository, the
 * mapping and the page. It is deliberately the same three apps the stories and the unit tests use, so a failure at
 * one level is recognisable at the others.
 *
 * It writes a whole file rather than clearing rows out of a shared database, because that is what a run does now
 * (ADR 0044): a snapshot is built, not migrated. `ALTSHELF_SNAPSHOT` says where, so the run and the server that
 * reads it agree.
 */
import { rmSync } from 'node:fs'
import { appsTable } from '../src/schema/apps.ts'
import { newsTable } from '../src/schema/news.ts'
import { sourcesTable } from '../src/schema/sources.ts'
import { versionsTable } from '../src/schema/versions.ts'
import { createSnapshot } from '../src/snapshot/create.ts'
import { rebuildSearchIndex } from '../src/snapshot/publish.ts'
import { recomputeCatalog } from '../src/write/recompute-catalog.ts'

const path = process.env['ALTSHELF_SNAPSHOT']
if (path === undefined || path === '') {
  throw new Error('ALTSHELF_SNAPSHOT is not set')
}

/** The host, and the id the registry would derive from the feed's URL — the two must agree or the submit flow's
 * duplicate check, which matches on the normalised id, misses this source. */
const HOST = 'stix.example'
const SOURCE_ID = `${HOST}/apps.json`

/**
 * A second source, whose own choice of three apps fills Today's picks, and a mature one, whose pictures wait to be asked
 * for, in News as everywhere.
 */
const PICKS_ID = 'harbour.example/apps.json'
const MATURE_ID = 'midnight.example/apps.json'
/**
 * Where AltStore PAL gets Clip. The first source holds apps for other stores as well, and PAL refuses such a source
 * (`canAddSource`), as it would in life.
 */
const MARKET_ID = 'clip.example/apps.json'
/** Where Classic and SideStore get Delta, for the same reason: they refuse a source with a PAL app in it. */
const CLASSICS_ID = 'delta.example/apps.json'
/**
 * The second source's apps. It features all but the first, which has a picture and so may stand on a card alone: no app
 * stands on two of Today's cards.
 */
const HARBOUR = [
  { bundleId: 'example.harbour.ledger', name: 'Ledger', subtitle: 'Every bill in one place' },
  { bundleId: 'example.harbour.tides', name: 'Tides', subtitle: 'High water, wherever you are' },
  { bundleId: 'example.harbour.lantern', name: 'Lantern', subtitle: 'A torch that dims slowly' },
  { bundleId: 'example.harbour.logbook', name: 'Logbook', subtitle: 'Where you sailed, and when' }
]
const MATURE_APP = 'example.midnight.gallery'

rmSync(path, { force: true })
const db = createSnapshot(path)

await db.insert(sourcesTable).values({
  id: SOURCE_ID,
  slug: 'stix',
  url: `https://${HOST}/apps.json`,
  trust: 'developer',
  flags: [],
  name: 'STiX Apps',
  subtitle: 'Emulators and utilities',
  description: 'A small source, kept current. Everything here is published by its own developer.',
  website: 'https://example.invalid',
  headerUrl: 'https://example.com/header.png',
  tint: 'oklch(0.55 0.15 250)',
  featuredApps: ['com.rileytestut.Delta'],
  appCount: 5,
  status: 'ok',
  lastFetchedAt: new Date('2026-09-03T00:00:00.000Z')
})

await db.insert(sourcesTable).values([
  {
    id: PICKS_ID,
    slug: 'harbour',
    url: `https://${PICKS_ID}`,
    trust: 'community',
    flags: [],
    name: 'Harbour Tools',
    tint: 'oklch(0.5 0.1 160)',
    featuredApps: HARBOUR.slice(1).map((app) => app.bundleId),
    appCount: HARBOUR.length,
    status: 'ok',
    lastFetchedAt: new Date('2026-09-03T00:00:00.000Z')
  },
  {
    id: MATURE_ID,
    slug: 'midnight',
    url: `https://${MATURE_ID}`,
    // Not `unverified`: the directory's test filters by that to find nothing.
    trust: 'community',
    flags: ['nsfw'],
    name: 'Midnight Shelf',
    featuredApps: [],
    appCount: 1,
    status: 'ok',
    lastFetchedAt: new Date('2026-09-03T00:00:00.000Z')
  },
  {
    id: MARKET_ID,
    slug: 'clip',
    url: `https://${MARKET_ID}`,
    trust: 'community',
    flags: [],
    name: 'Clip Kiosk',
    featuredApps: [],
    appCount: 1,
    status: 'ok',
    lastFetchedAt: new Date('2026-09-03T00:00:00.000Z')
  },
  {
    id: CLASSICS_ID,
    slug: 'classics',
    url: `https://${CLASSICS_ID}`,
    trust: 'community',
    flags: [],
    name: 'Classics Kiosk',
    featuredApps: [],
    appCount: 1,
    status: 'ok',
    lastFetchedAt: new Date('2026-09-03T00:00:00.000Z')
  }
])

await db.insert(appsTable).values([
  {
    sourceId: SOURCE_ID,
    bundleId: 'com.rileytestut.Delta',
    name: 'Delta',
    subtitle: 'Classic games, one app',
    developer: 'Riley Testut',
    description: 'An all-in-one emulator for classic consoles, with save states and controller support.',
    category: 'games',
    kinds: ['ipa'],
    beta: false,
    latestVersion: '1.7.1',
    latestDate: new Date('2026-09-01T00:00:00.000Z'),
    tint: 'oklch(0.6 0.2 20)',
    screenshots: [
      { url: 'https://example.com/delta-1.png', width: 1170, height: 2532, device: 'iphone' },
      { url: 'https://example.com/delta-2.png', width: 1170, height: 2532, device: 'iphone' }
    ],
    permissions: { entitlements: ['com.apple.developer.jit'], privacy: { NSCameraUsageDescription: 'To scan.' } }
  },
  {
    sourceId: SOURCE_ID,
    bundleId: 'com.rileytestut.Clip',
    name: 'Clip',
    subtitle: 'A clipboard that remembers',
    developer: 'Riley Testut',
    category: 'utilities',
    kinds: ['pal'],
    beta: false,
    screenshots: []
  },
  {
    sourceId: SOURCE_ID,
    bundleId: 'org.dolphin-emu.dolphinios',
    name: 'DolphiniOS',
    developer: 'OatmealDome',
    category: 'games',
    kinds: ['pal', 'ipa'],
    beta: false,
    screenshots: []
  },
  // AltStore's own feed lists its apps twice, the second as a pre-release build; the row says so with a badge.
  {
    sourceId: SOURCE_ID,
    bundleId: 'com.rileytestut.Delta.Beta',
    name: 'Delta Beta',
    subtitle: 'The next Delta, early',
    developer: 'Riley Testut',
    category: 'games',
    kinds: ['ipa'],
    beta: true,
    tint: 'oklch(0.6 0.2 20)',
    screenshots: []
  },
  // A real one's id, which ends like a file and is a page all the same.
  {
    sourceId: SOURCE_ID,
    bundleId: 'in.umango.xml',
    name: 'Umango',
    category: 'utilities',
    kinds: ['pal', 'ipa'],
    beta: false,
    screenshots: []
  }
])

await db.insert(appsTable).values([
  ...HARBOUR.map((app, index) => ({
    ...app,
    sourceId: PICKS_ID,
    developer: 'Harbour',
    category: 'utilities',
    kinds: ['pal', 'ipa'],
    beta: false,
    // One of them is new: New and updated shows at most one app of a source.
    ...(index === 0 ? { latestDate: new Date('2026-08-31T00:00:00.000Z') } : {}),
    tint: 'oklch(0.5 0.1 160)',
    screenshots:
      index === 0 ? [{ url: 'https://example.com/ledger-1.png', width: 1170, height: 2532, device: 'iphone' }] : []
  })),
  {
    sourceId: MARKET_ID,
    bundleId: 'com.rileytestut.Clip',
    marketplaceId: '6480457636',
    name: 'Clip',
    category: 'utilities',
    kinds: ['pal'],
    beta: false,
    screenshots: []
  },
  {
    sourceId: CLASSICS_ID,
    bundleId: 'com.rileytestut.Delta',
    name: 'Delta',
    category: 'games',
    kinds: ['ipa'],
    beta: false,
    screenshots: []
  },
  {
    sourceId: MATURE_ID,
    bundleId: MATURE_APP,
    name: 'Night Gallery',
    category: 'entertainment',
    kinds: ['ipa'],
    beta: false,
    screenshots: []
  }
])

await db.insert(versionsTable).values([
  {
    sourceId: SOURCE_ID,
    bundleId: 'com.rileytestut.Delta',
    version: '1.7.1',
    position: 0,
    // Feather and LiveContainer are handed the file itself.
    downloadUrl: `https://${HOST}/delta.ipa`,
    date: new Date('2026-09-01T00:00:00.000Z'),
    size: 41_943_040,
    minOs: '15.0',
    kind: 'ipa',
    notes: 'Nintendo DS support, and a control layout you can move.'
  },
  {
    sourceId: SOURCE_ID,
    bundleId: 'com.rileytestut.Delta',
    version: '1.7.0',
    build: '1701',
    position: 1,
    date: new Date('2026-08-01T00:00:00.000Z'),
    size: 41_000_000,
    kind: 'ipa'
  }
])

await db.insert(newsTable).values([
  {
    sourceId: SOURCE_ID,
    identifier: 'delta-1-7',
    title: 'Delta 1.7 brings Nintendo DS support',
    caption: 'Two screens, one app, and a control layout you can move where you like.',
    date: new Date('2026-09-02T00:00:00.000Z'),
    appBundleId: 'com.rileytestut.Delta',
    imageUrl: 'https://example.com/news-delta.png',
    tint: 'oklch(0.5 0.15 250)'
  },
  {
    sourceId: SOURCE_ID,
    identifier: 'pal-open',
    title: 'AltStore PAL is open in France',
    // Without a picture, so the app's icon stands for one.
    appBundleId: 'com.rileytestut.Clip',
    date: new Date('2026-08-28T00:00:00.000Z')
  },
  {
    sourceId: MATURE_ID,
    identifier: 'new-pictures',
    title: 'New pictures in the gallery',
    caption: 'Forty of them.',
    date: new Date('2026-08-30T00:00:00.000Z'),
    imageUrl: 'https://example.com/news-midnight.png',
    appBundleId: MATURE_APP
  }
])

// The hub reads `catalog`, not `apps`: one row per bundle id across every source. An index run recomputes it,
// and this fixture stands in for one, so the home shelves and the browse page have something to render.
await recomputeCatalog(db, [
  'com.rileytestut.Delta',
  'com.rileytestut.Clip',
  'org.dolphin-emu.dolphinios',
  'com.rileytestut.Delta.Beta',
  ...HARBOUR.map((app) => app.bundleId),
  MATURE_APP,
  'in.umango.xml'
])

await rebuildSearchIndex(db)

console.log(`seeded ${path}`)
process.exit(0)
