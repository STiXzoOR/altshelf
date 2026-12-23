/**
 * `pnpm indexer:await-served`
 *
 * What `index.yml` runs after asking Vercel for a deployment: reads the date of the snapshot at `ALTSHELF_SNAPSHOT`,
 * then asks the site for its own until the two agree. Fails when they do not within fifteen minutes; a build takes
 * about one.
 */
import { setTimeout as sleep } from 'node:timers/promises'
import { sources } from '@altshelf/db/repository/sources'
import { requirePath } from '@altshelf/db/snapshot/locate'
import { openSnapshot } from '@altshelf/db/snapshot/open'
import { awaitServed } from '../src/await-served.ts'

const HEALTH = 'https://altshelf.app/api/health'

interface Health {
  lastIndexedAt: string | null
}

const published = await sources.lastIndexedAt(openSnapshot(requirePath(), { readOnly: true }))
if (published === null) {
  process.stderr.write('::error::the published snapshot has never read a feed\n')
  process.exit(1)
}

const result = await awaitServed({
  published,
  lastIndexedAt: async () => {
    const response = await fetch(HEALTH, { signal: AbortSignal.timeout(10_000) })
    if (!response.ok) {
      throw new Error(`${HEALTH} answered ${response.status}`)
    }
    return ((await response.json()) as Health).lastIndexedAt
  },
  now: () => Date.now(),
  sleep: async (ms) => sleep(ms),
  timeoutMs: 15 * 60_000,
  intervalMs: 15_000
})

if (!result.served) {
  process.stderr.write(
    `::error::the site does not serve the catalogue of ${published.toISOString()}; its last answer was ` +
      `"${result.last}". The deployment this run asked for failed or never started: see the project on Vercel.\n`
  )
  process.exit(1)
}
process.stdout.write(`the site serves the catalogue of ${result.last}\n`)
