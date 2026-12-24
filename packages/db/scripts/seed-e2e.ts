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
    tint: 'oklch(0.5 0.15 250)'
  },
  {
    sourceId: SOURCE_ID,
    identifier: 'pal-open',
    title: 'AltStore PAL is open in France',
    date: new Date('2026-08-28T00:00:00.000Z')
  }
])

// The hub reads `catalog`, not `apps`: one row per bundle id across every source. An index run recomputes it,
// and this fixture stands in for one, so the home shelves and the browse page have something to render.
await recomputeCatalog(db, [
  'com.rileytestut.Delta',
  'com.rileytestut.Clip',
  'org.dolphin-emu.dolphinios',
  'com.rileytestut.Delta.Beta',
  'in.umango.xml'
])

await rebuildSearchIndex(db)

console.log(`seeded ${path}`)
process.exit(0)
