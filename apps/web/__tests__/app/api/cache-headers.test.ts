import { Renderer } from '@takumi-rs/core'
import { container } from '@takumi-rs/helpers'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { expectNotFound } from '../../helpers/catalog.ts'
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

vi.mock('@/data/share', async () => ({ share: (await import('../../helpers/share.ts')).currentShare }))

/** The site's own image route, which a card asks for its icons. */
let icon = () => new HttpResponse(new Uint8Array(PNG), { headers: { 'content-type': 'image/png' } })
const server = setupServer(http.get('https://altshelf.app/_next/image', () => icon()))

/** A real picture, because a card draws no other. */
const PNG = await new Renderer({}).render(container({ style: { width: 32, height: 32, backgroundColor: '#ff0000' } }), {
  width: 32,
  height: 32,
  format: 'png'
})

const CACHED = 'public, s-maxage=31536000, stale-while-revalidate=86400'

const search = await import('@/app/api/v1/search/route')
const sources = await import('@/app/api/v1/sources/route')
const source = await import('@/app/api/v1/sources/[slug]/route')
const app = await import('@/app/api/v1/apps/[bundleId]/route')
const sourceIds = await import('@/app/api/source-ids/route')
const health = await import('@/app/api/health/route')
const qr = await import('@/app/api/qr/route')
const versions = await import('@/app/api/versions/route')

type Params = Record<'bundleId' | 'category' | 'id' | 'locale' | 'slug' | 'store', string>
type ImageModule = { default: (props: { params: Promise<Params> }) => Promise<Response> }

/** Every share image there is, by its file, so that one added tomorrow is asked too. */
const images = Object.entries(
  import.meta.glob<ImageModule>('../../../app/**/opengraph-image.tsx', { eager: true })
).map(([file, module]) => [file.replace('../../../', ''), module] as const)

const subject = Promise.resolve({
  locale: 'en-GB',
  store: 'all',
  slug: 'stix',
  bundleId: 'com.rileytestut.Delta',
  category: 'games',
  id: 'delta-1-7'
})

const request = (path: string): Request => new Request(`https://altshelf.app${path}`)
const slug = Promise.resolve({ locale: 'en-GB', slug: 'stix' })
const bundleId = Promise.resolve({ locale: 'en-GB', bundleId: 'com.rileytestut.Delta' })

/** Every handler that answers the public, by its file, so the list can be held against the tree. */
const HANDLERS: Record<string, () => Promise<Response>> = {
  'app/api/qr/route.ts': () => qr.GET(request('/api/qr?path=/apps/com.rileytestut.Delta')),
  'app/api/versions/route.ts': () => versions.GET(request('/api/versions?app=com.rileytestut.Delta')),
  'app/api/v1/search/route.ts': () => search.GET(request('/api/v1/search?q=delta')),
  'app/api/source-ids/route.ts': () => sourceIds.GET(request('/api/source-ids')),
  'app/api/v1/sources/route.ts': () => sources.GET(request('/api/v1/sources')),
  'app/api/v1/sources/[slug]/route.ts': () => source.GET(request('/api/v1/sources/stix'), { params: slug }),
  'app/api/v1/apps/[bundleId]/route.ts': () =>
    app.GET(request('/api/v1/apps/com.rileytestut.Delta'), { params: bundleId }),
  ...Object.fromEntries(images.map(([file, module]) => [file, () => module.default({ params: subject })]))
}

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' })
})

afterEach(() => {
  resetHub()
})

afterAll(() => {
  server.close()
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

  it('keeps a card whose icon did not come for a minute, so the next one may have it', async () => {
    const whole = icon
    icon = () => new HttpResponse(null, { status: 502 })
    const answer = HANDLERS['app/[locale]/[store]/apps/[bundleId]/opengraph-image.tsx']
    const response = await answer?.()
    icon = whole

    expect(response?.status).toBe(200)
    expect(response?.headers.get('cache-control')).toBe('public, s-maxage=60')
  })

  it.each(images.filter(([file]) => /\[(bundleId|category|slug)\]/.test(file)))(
    '%s is a 404 where its page is, which the edge does not keep',
    async (_file, module) => {
      const nobody = {
        locale: 'en-GB',
        store: 'all',
        slug: 'nobody',
        bundleId: 'com.example.nobody',
        category: 'nonsense',
        id: 'nothing'
      }

      await expectNotFound(() => module.default({ params: Promise.resolve(nobody) }))
    }
  )

  it('leaves a refusal out: a mistake in a query is answered again', async () => {
    const response = await search.GET(request('/api/v1/search?sort=nonsense'))

    expect(response.status).toBe(400)
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it('leaves the health check out', async () => {
    expect((await health.GET()).headers.get('cache-control')).toBe('no-store')
  })
})
