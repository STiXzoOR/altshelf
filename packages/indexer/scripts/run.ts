/**
 * `pnpm indexer:run [--limit <n>] [--only <slug>]`
 *
 * A workspace script rather than an `altshelf index` sub-command, for the reason ADR 0030 records: `@altshelf/cli`
 * is published and `@altshelf/db`, `@altshelf/indexer` and `@altshelf/registry` are not. Indexing AltShelf's own
 * registry into AltShelf's own database is not something a stranger who installed the CLI could use.
 *
 * The same run is what the cron route calls; this is the way to trigger it by hand.
 */
import { rmSync } from 'node:fs'
import { normalizeSourceId } from '@altshelf/core/source-id'
import { openForWriting, requirePath } from '@altshelf/db/snapshot/locate'
import { rebuildSearchIndex, vacuumInto } from '@altshelf/db/snapshot/publish'
import { syncCategoryOverrides } from '@altshelf/db/write/category-overrides'
import { syncEmulatorOverrides } from '@altshelf/db/write/emulator-overrides'
import { syncRegistry } from '@altshelf/db/write/sync-registry'
import { CATEGORY_OVERRIDES } from '@altshelf/registry/category-overrides'
import { EMULATOR_OVERRIDES } from '@altshelf/registry/emulator-overrides'
import { loadRegistry } from '@altshelf/registry/load'
import { lookupAppStore } from '../src/app-store.ts'
import { fetchFeed } from '../src/fetcher.ts'
import { indexAll } from '../src/run.ts'

const argv = process.argv.slice(2)
const valueOf = (name: string): string | undefined => {
  const index = argv.indexOf(`--${name}`)
  return index === -1 ? undefined : argv[index + 1]
}

const path = requirePath()

const only = valueOf('only')
const limit = valueOf('limit')

const entries = (await loadRegistry())
  .filter((entry) => only === undefined || entry.slug === only)
  .map((entry) => ({
    id: normalizeSourceId(entry.url),
    slug: entry.slug,
    url: entry.url,
    trust: entry.trust,
    flags: entry.flags,
    origins: entry.origins,
    blocked: entry.blocked,
    ...(entry.group === undefined ? {} : { group: entry.group })
  }))

const db = openForWriting(path)

// The registry folder is present here, so this is where a merged entry becomes rows.
await syncRegistry(db, entries)
const overridden = [
  ...(await syncCategoryOverrides(db, CATEGORY_OVERRIDES)),
  ...(await syncEmulatorOverrides(db, EMULATOR_OVERRIDES))
]

const report = await indexAll({
  db,
  entries,
  fetchFeed,
  lookupAppStore: (bundleIds) => lookupAppStore(bundleIds, { fetchFeed }),
  alsoRecompute: overridden,
  // A category depends on rules in this repository as much as on the feeds, so a changed rule has to reach the apps
  // whose feeds did not change. It costs little: one read and a few batches, in a local file.
  recompute: 'all',
  now: () => new Date(),
  // Nothing to invalidate: a deployment replaces every cached page at once (ADR 0044), and the deployment is what
  // this run asks for when it has finished writing.
  invalidate: () => {},
  ...(limit === undefined ? {} : { limit: Number(limit) })
})

// The index the site searches through, rebuilt once rather than per row, and then the packed copy the deployment
// carries. `--publish` names where that copy goes; without it the run leaves the working file it opened.
await rebuildSearchIndex(db)
const publish = valueOf('publish')
if (publish !== undefined) {
  rmSync(publish, { force: true })
  await vacuumInto(db, publish)
}

process.stdout.write(
  `attempted ${report.attempted}, ok ${report.ok}, unchanged ${report.unchanged}, ` +
    `failed ${report.failed}, in ${Math.round(report.durationMs / 1000)}s\n` +
    `the App Store answered for ${report.appStore.answered} of ${report.appStore.asked} apps\n`
)
