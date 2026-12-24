import { createSerwistRoute } from '@serwist/turbopack'
import { spawnSync } from 'node:child_process'
import { OFFLINE_PATHS } from '@/lib/offline-paths'
import { revisionOf } from '@/lib/revision'

/**
 * The service worker, at `/serwist/sw.js`.
 *
 * Built once, with the site, and served as a file. It keeps the offline page from its installation and nothing else:
 * every script of the build would be two megabytes for a reader who opened one page.
 *
 * To withdraw it, keep this route: without it the update fails, and every phone stays with the worker it has. Give
 * `app/sw.ts` a worker that calls `skipWaiting()` and, as it activates, deletes every cache, calls
 * `registration.unregister()` and reloads its windows. Take `SerwistProvider` out of the layout in the same deployment,
 * or the next page registers it again. The provider's `disable` only stops new readers from getting one.
 */
const revision = revisionOf(process.env, () => spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout)

const worker = createSerwistRoute({
  swSrc: 'app/sw.ts',
  useNativeEsbuild: true,
  globPatterns: [],
  additionalPrecacheEntries: OFFLINE_PATHS.map((url) => ({ url, revision }))
})

// Next reads these three from the source, so they are written out rather than taken from the route Serwist makes.
export const dynamic = 'force-static'
export const dynamicParams = false
export const revalidate = false

export const generateStaticParams = worker.generateStaticParams
export const GET = worker.GET
