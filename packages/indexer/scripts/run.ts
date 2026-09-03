/**
 * `pnpm indexer:run [--limit <n>] [--only <slug>]`
 *
 * A workspace script rather than an `altshelf index` sub-command, for the reason ADR 0030 records: `@altshelf/cli`
 * is published and `@altshelf/db`, `@altshelf/indexer` and `@altshelf/registry` are not. Indexing AltShelf's own
 * registry into AltShelf's own database is not something a stranger who installed the CLI could use.
 *
 * The same run is what the cron route calls; this is the way to trigger it by hand.
 */
import { normalizeSourceId } from '@altshelf/core/source-id'
import { createDb } from '@altshelf/db/client'
import { syncRegistry } from '@altshelf/db/write/sync-registry'
import { loadRegistry } from '@altshelf/registry/load'
import { fetchFeed } from '../src/fetcher.ts'
import { indexAll } from '../src/run.ts'

const argv = process.argv.slice(2)
const valueOf = (name: string): string | undefined => {
  const index = argv.indexOf(`--${name}`)
  return index === -1 ? undefined : argv[index + 1]
}

const url = process.env['DATABASE_URL']
if (url === undefined || url === '') {
  process.stderr.write('DATABASE_URL is not set\n')
  process.exit(1)
}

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

const db = createDb({ url, mode: 'indexer' })

// The registry folder is present here, so this is where a merged entry becomes rows.
await syncRegistry(db, entries)

const report = await indexAll({
  db,
  entries,
  fetchFeed,
  now: () => new Date(),
  // Nothing to invalidate from a shell: the cache lives in the deployment, and the cron route is what holds it.
  invalidate: () => {},
  ...(limit === undefined ? {} : { limit: Number(limit) })
})

process.stdout.write(
  `attempted ${report.attempted}, ok ${report.ok}, unchanged ${report.unchanged}, ` +
    `failed ${report.failed}, in ${Math.round(report.durationMs / 1000)}s\n`
)
