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
import { createDb } from '@altshelf/db/client'
import { syncRegistry } from '@altshelf/db/write/sync-registry'
import { loadRegistry } from '@altshelf/registry/load'

const url = process.env['DATABASE_URL']
if (url === undefined || url === '') {
  process.stderr.write('DATABASE_URL is not set\n')
  process.exit(1)
}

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

const written = await syncRegistry(createDb({ url, mode: 'indexer' }), entries)
process.stdout.write(`synced ${written} registry entries\n`)
