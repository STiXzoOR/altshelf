/**
 * `pnpm indexer:await-served`
 *
 * What `deploy.yml` ends with: reads the date of the snapshot at `ALTSHELF_SNAPSHOT`, then asks the site until it serves
 * that catalogue from the deployment named in `ALTSHELF_DEPLOYMENT_ID`. Fails when it does not within fifteen minutes; the
 * domain changes hands in seconds. Without a name, any deployment with that catalogue will do.
 */
import { setTimeout as sleep } from 'node:timers/promises'
import { sources } from '@altshelf/db/repository/sources'
import { requirePath } from '@altshelf/db/snapshot/locate'
import { openSnapshot } from '@altshelf/db/snapshot/open'
import { awaitServed, type Health } from '../src/await-served.ts'

const HEALTH = 'https://altshelf.app/api/health'

const published = await sources.lastIndexedAt(openSnapshot(requirePath(), { readOnly: true }))
if (published === null) {
  process.stderr.write('::error::the published snapshot has never read a feed\n')
  process.exit(1)
}

const deployment = process.env['ALTSHELF_DEPLOYMENT_ID']

const result = await awaitServed({
  published,
  ...(deployment === undefined || deployment === '' ? {} : { deployment }),
  health: async () => {
    const response = await fetch(HEALTH, { signal: AbortSignal.timeout(10_000) })
    if (!response.ok) {
      throw new Error(`${HEALTH} answered ${response.status}`)
    }
    return (await response.json()) as Health
  },
  now: () => Date.now(),
  sleep: async (ms) => sleep(ms),
  timeoutMs: 15 * 60_000,
  intervalMs: 15_000
})

if (!result.served) {
  process.stderr.write(
    `::error::the site does not serve the catalogue of ${published.toISOString()} from the deployment ` +
      `${deployment ?? '(any)'}; its last answer was "${result.last}". The deployment has not taken the domain, which it ` +
      `also does not after a rollback on Vercel until one is promoted: see the project there.\n`
  )
  process.exit(1)
}
process.stdout.write(`the site serves the catalogue of ${result.last}\n`)
