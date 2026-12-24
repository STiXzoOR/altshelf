import { createSerwistRoute } from '@serwist/turbopack'
import { spawnSync } from 'node:child_process'
import { OFFLINE_PATHS } from '@/lib/offline-paths'
import { revisionOf } from '@/lib/revision'

/**
 * The service worker, at `/serwist/sw.js`.
 *
 * Built once, with the site, and served as a file. It keeps the offline page from its installation and nothing else:
 * every script of the build would be two megabytes for a reader who opened one page.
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
