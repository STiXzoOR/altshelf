import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import { STIX } from '@altshelf/constants/test-support/catalog'
import { appSchema, errorSchema, sourceDetailSchema, sourceSchema } from '@/lib/api/schemas'
import { resetCatalog, SOURCE, stubCatalog } from '../../helpers/catalog.ts'
import { CANONICAL, EMPTY, resetHub, stubHub } from '../../helpers/hub.ts'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog.ts')
  return { repository: helpers.currentRepository }
})

const sources = await import('@/app/api/v1/sources/route')
const source = await import('@/app/api/v1/sources/[slug]/route')
const app = await import('@/app/api/v1/apps/[bundleId]/route')

const request = (path: string): Request => new Request(`https://altshelf.app${path}`)

const json = async (response: Response): Promise<Record<string, unknown>> => response.json()

const web = join(import.meta.dirname, '../../../')

afterEach(() => {
  resetHub()
  resetCatalog()
})

describe('the public API', () => {
  it.each([
    ['/api/v1/sources', async () => sources.GET(request('/api/v1/sources'))],
    [
      '/api/v1/sources/stix',
      async () => source.GET(request('/api/v1/sources/stix'), { params: Promise.resolve({ slug: 'stix' }) })
    ],
    [
      '/api/v1/apps/com.rileytestut.Delta',
      async () =>
        app.GET(request('/api/v1/apps/com.rileytestut.Delta'), {
          params: Promise.resolve({ bundleId: 'com.rileytestut.Delta' })
        })
    ]
  ])('%s carries the cache and CORS headers §7.8 fixes', async (_path, call) => {
    const response = await call()

    expect(response.headers.get('cache-control')).toBe('public, s-maxage=31536000, stale-while-revalidate=86400')
    expect(response.headers.get('access-control-allow-origin')).toBe('*')
  })

  it('validates its own response against the published schema', async () => {
    const body = await json(await sources.GET(request('/api/v1/sources')))

    expect(() => z.array(sourceSchema).parse(body['sources'])).not.toThrow()
  })

  it('says which source is mature, in the list and on its own, so a client can leave its picture out', async () => {
    const mature = { ...STIX, sensitive: true }
    stubHub({ directory: () => Promise.resolve({ sources: [mature, STIX], total: 2 }) })
    const list = await json(await sources.GET(request('/api/v1/sources')))
    expect(
      z
        .array(sourceSchema)
        .parse(list['sources'])
        .map((one) => one.sensitive)
    ).toEqual([true, undefined])

    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, sensitive: true }) })
    const one = await json(await source.GET(request('/x'), { params: Promise.resolve({ slug: 'stix' }) }))
    expect(sourceDetailSchema.parse(one['source']).sensitive).toBe(true)
  })

  it('answers one source with everything a client needs to add it', async () => {
    const body = await json(await source.GET(request('/x'), { params: Promise.resolve({ slug: 'stix' }) }))
    const parsed = sourceDetailSchema.parse(body['source'])

    expect(parsed.slug).toBe('stix')
    expect(parsed.feedUrl).toBe('https://stix.example/apps.json')
    // Most clients refuse a whole source over one app that is not for them, so a client has to be told.
    expect(parsed).toMatchObject({ hasPalApp: false, hasOtherApp: false })
  })

  it('answers one app with every source that carries it', async () => {
    const body = await json(
      await app.GET(request('/x'), { params: Promise.resolve({ bundleId: 'com.rileytestut.Delta' }) })
    )
    const parsed = appSchema.parse(body['app'])

    expect(parsed.bundleId).toBe('com.rileytestut.Delta')
    expect(parsed.carriers.map((carrier) => carrier.slug)).toEqual(['stix'])
    // The carrier's feed address, so a client — and the canonical page's own Get — can install from that source.
    expect(parsed.carriers[0]?.feedUrl).toBe('https://stix.example/apps.json')
    // What that copy installs with and where its file is: another carrier's may be of another kind.
    expect(parsed.carriers[0]).toMatchObject({
      kinds: ['ipa'],
      hasPalApp: false,
      hasOtherApp: true,
      downloadUrl: 'https://cdn.example/delta-1.7.1.ipa',
      size: 41_943_040
    })
  })

  it('leaves out the file a carrier does not have', async () => {
    const carriers = CANONICAL.carriers.map((carrier) => ({
      source: carrier.source,
      canonical: carrier.canonical,
      labels: carrier.labels,
      kinds: ['pal'] as const,
      installHref: carrier.installHref,
      feedUrl: carrier.feedUrl,
      hasPalApp: true,
      hasOtherApp: false
    }))
    stubHub({ canonicalApp: () => Promise.resolve({ ...CANONICAL, carriers }) })
    const body = await json(
      await app.GET(request('/x'), { params: Promise.resolve({ bundleId: 'com.rileytestut.Delta' }) })
    )

    expect(appSchema.parse(body['app']).carriers[0]).not.toHaveProperty('downloadUrl')
  })

  it('404s with a shaped error rather than an empty body', async () => {
    const response = await source.GET(request('/x'), { params: Promise.resolve({ slug: 'nothing' }) })

    expect(response.status).toBe(404)
    expect(errorSchema.parse(await response.json())).toBeTruthy()
  })

  it('never exposes a blocked source', async () => {
    // The seam filters them, so the API cannot list one by forgetting to. An empty catalogue is what a
    // deployment where every source is blocked looks like.
    stubHub(EMPTY)
    const body = await json(await sources.GET(request('/api/v1/sources')))

    expect(body['sources']).toEqual([])
  })

  it('has no write endpoint', () => {
    // §7.8. A route file exporting POST, PUT, PATCH or DELETE under /api/v1 is the failure.
    const offenders = globSync('app/api/v1/**/route.ts', { cwd: web }).filter((file) =>
      /export\s+(?:async\s+)?function\s+(POST|PUT|PATCH|DELETE)/.test(readFileSync(join(web, file), 'utf8'))
    )

    expect(offenders).toEqual([])
  })
})
