/**
 * `pnpm registry:sync` — makes the database's `sources` table agree with the registry files.
 *
 * A deploy step rather than something the cron route does. Spec §5.4 has `loadRegistry` reading the folder at build
 * time, and the reason is practical: a serverless function cannot read 285 files that were never bundled into it,
 * and shipping them into the function so it could re-read them on every tick would be worse than doing it once per
 * deploy. Merging a registry pull request triggers a deploy, so the spec's guarantee holds — a merged entry becomes
 * rows before the next run.
 */
import { normalizeSourceId } from '@altshelf/core/source-id'
import { openForWriting, requirePath } from '@altshelf/db/snapshot/locate'
import { syncCategoryOverrides } from '@altshelf/db/write/category-overrides'
import { syncEmulatorOverrides } from '@altshelf/db/write/emulator-overrides'
import { recomputeCatalog } from '@altshelf/db/write/recompute-catalog'
import { syncRegistry } from '@altshelf/db/write/sync-registry'
import { CATEGORY_OVERRIDES } from '@altshelf/registry/category-overrides'
import { EMULATOR_OVERRIDES } from '@altshelf/registry/emulator-overrides'
import { loadRegistry } from '@altshelf/registry/load'

const entries = (await loadRegistry()).map((entry) => ({
  id: normalizeSourceId(entry.url),
  slug: entry.slug,
  url: entry.url,
  trust: entry.trust,
  flags: entry.flags,
  origins: entry.origins,
  blocked: entry.blocked,
  ...(entry.group === undefined ? {} : { group: entry.group })
}))

const db = openForWriting(requirePath())
const written = await syncRegistry(db, entries)

// Recomputed here because this is the last anyone hears of the change: the next run finds the table already agreeing
// with the file, and would leave these rows as they were.
await recomputeCatalog(db, [
  ...(await syncCategoryOverrides(db, CATEGORY_OVERRIDES)),
  ...(await syncEmulatorOverrides(db, EMULATOR_OVERRIDES))
])
process.stdout.write(`synced ${written} registry entries\n`)
