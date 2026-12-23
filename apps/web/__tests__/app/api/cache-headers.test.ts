import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CANONICAL, resetHub, stubHub } from '../../helpers/hub.ts'

/**
 * What the API and the share images tell the edge (ADR 0048).
 *
 * They read the same file the pages do, so their answers change when the pages' do: at a deployment, which starts with
 * an empty cache. `api/health` is the exception, because a health check served from a cache reports the past.
 */
vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog.ts')
  return { repository: helpers.currentRepository }
})

const CACHED = 'public, s-maxage=31536000, stale-while-revalidate=86400'

const search = await import('@/app/api/v1/search/route')
const sources = await import('@/app/api/v1/sources/route')
const source = await import('@/app/api/v1/sources/[slug]/route')
const app = await import('@/app/api/v1/apps/[bundleId]/route')
const health = await import('@/app/api/health/route')
const hubImage = await import('@/app/[locale]/[store]/(hub)/opengraph-image')
const sourceImage = await import('@/app/[locale]/[store]/(hub)/sources/[slug]/opengraph-image')
const appImage = await import('@/app/[locale]/[store]/(hub)/apps/[bundleId]/opengraph-image')

const request = (path: string): Request => new Request(`https://altshelf.app${path}`)
const slug = Promise.resolve({ locale: 'en-GB', slug: 'stix' })
const bundleId = Promise.resolve({ locale: 'en-GB', bundleId: 'com.rileytestut.Delta' })

/** Every handler that answers the public, by its file, so the list can be held against the tree. */
const HANDLERS: Record<string, () => Promise<Response>> = {
  'app/api/v1/search/route.ts': () => search.GET(request('/api/v1/search?q=delta')),
  'app/api/v1/sources/route.ts': () => sources.GET(request('/api/v1/sources')),
  'app/api/v1/sources/[slug]/route.ts': () => source.GET(request('/api/v1/sources/stix'), { params: slug }),
  'app/api/v1/apps/[bundleId]/route.ts': () =>
    app.GET(request('/api/v1/apps/com.rileytestut.Delta'), { params: bundleId }),
  'app/[locale]/[store]/(hub)/opengraph-image.tsx': () =>
    hubImage.default({ params: Promise.resolve({ locale: 'en-GB' }) }),
  'app/[locale]/[store]/(hub)/sources/[slug]/opengraph-image.tsx': () => sourceImage.default({ params: slug }),
  'app/[locale]/[store]/(hub)/apps/[bundleId]/opengraph-image.tsx': () => appImage.default({ params: bundleId })
}

afterEach(() => {
  resetHub()
})

describe('every public API response and Open Graph image is cacheable until the next deployment', () => {
  it('lists every one there is', () => {
    const web = join(import.meta.dirname, '../../..')
    const files = globSync(['app/api/**/route.ts', 'app/**/opengraph-image.tsx'], { cwd: web })
      // A handler that is not listed has nobody checking what it says; one that never caches says so itself.
      .filter((file) => !readFileSync(join(web, file), 'utf8').includes("'cache-control': 'no-store'"))

    expect(files.toSorted()).toEqual(Object.keys(HANDLERS).toSorted())
  })

  it.each(Object.entries(HANDLERS))('%s', async (_file, answer) => {
    stubHub({ canonicalApp: () => Promise.resolve(CANONICAL) })
    const response = await answer()

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe(CACHED)
  })

  it('leaves a refusal out: a mistake in a query is answered again', async () => {
    const response = await search.GET(request('/api/v1/search?sort=nonsense'))

    expect(response.status).toBe(400)
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('leaves the health check out', async () => {
    expect((await health.GET()).headers.get('cache-control')).toBe('no-store')
  })
})
