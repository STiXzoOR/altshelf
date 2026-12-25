/**
 * `pnpm indexer:await-served`
 *
 * What `deploy.yml` ends with: reads the date of the snapshot at `ALTSHELF_SNAPSHOT`, then asks the site until it serves
 * that catalogue from the deployment named in `ALTSHELF_DEPLOYMENT_ID`. Fails when it does not within fifteen minutes; the
 * domain changes hands in seconds. Without a name, any deployment with that catalogue will do.
 *
 * Then it asks as the site's own router does, and fails when an answer is not the router's to use (`router-check.ts`).
 */
import { setTimeout as sleep } from 'node:timers/promises'
import { sources } from '@altshelf/db/repository/sources'
import { requirePath } from '@altshelf/db/snapshot/locate'
import { openSnapshot } from '@altshelf/db/snapshot/open'
import { awaitServed, type Health } from '../src/await-served.ts'
import { unanswered } from '../src/router-check.ts'

const SITE = 'https://altshelf.app'
const HEALTH = `${SITE}/api/health`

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

const wrong = await unanswered(async (request) => {
  const response = await fetch(`${SITE}${request.path}?_rsc=${request.isPrefetch ? 'ahead' : 'tap'}`, {
    headers: {
      rsc: '1',
      // English, or a start page would send this on to another language.
      'accept-language': 'en',
      ...(request.isPrefetch ? { 'next-router-prefetch': '1', 'next-router-segment-prefetch': '/_tree' } : {})
    },
    signal: AbortSignal.timeout(20_000)
  })
  await response.body?.cancel()
  return { status: response.status, type: response.headers.get('content-type') ?? 'nothing' }
})
if (wrong.length > 0) {
  process.stderr.write(
    `::error::the site is live, and a tap on these pages loads the whole site again: ${wrong.join('; ')}. ` +
      `See apps/web/lib/store-routes.ts.\n`
  )
  process.exit(1)
}
process.stdout.write('the site answers its own router\n')
