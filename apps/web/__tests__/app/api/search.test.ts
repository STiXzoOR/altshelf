import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'
import type { Listing } from '@altshelf/constants/catalog'
import { DELTA, STIX } from '@altshelf/constants/test-support/catalog'
import { searchQueryFrom, searchResponseSchema } from '@/lib/api/search-schema'
import { EMPTY, resetHub, stubHub } from '../../helpers/hub.ts'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const route = await import('@/app/api/v1/search/route')

const request = (path: string): Request => new Request(`https://altshelf.app${path}`)

const json = async (response: Response): Promise<unknown> => response.json()

afterEach(() => {
  resetHub()
})

describe('GET /api/v1/search', () => {
  it('reads every filter §7.4 names from the query string', () => {
    const url =
      '/api/v1/search?q=delta&store=pal&category=games&except=social&source=stix&flags=tweaked&trust=community&sort=recent'
    const parsed = searchQueryFrom(new URL(`https://altshelf.app${url}`).searchParams)

    expect(parsed.success && parsed.data).toEqual({
      q: 'delta',
      store: 'pal',
      category: 'games',
      except: 'social',
      source: 'stix',
      flags: ['tweaked'],
      trust: 'community',
      sort: 'recent'
    })
  })

  it('reads repeated and comma-separated flags the same way', () => {
    const repeated = searchQueryFrom(new URLSearchParams('q=x&flags=nsfw&flags=tweaked'))
    const listed = searchQueryFrom(new URLSearchParams('q=x&flags=nsfw,tweaked'))

    expect(repeated.success && repeated.data.flags).toEqual(['nsfw', 'tweaked'])
    expect(listed.success && listed.data.flags).toEqual(['nsfw', 'tweaked'])
  })

  it('refuses a filter value outside the closed set rather than ignoring it', async () => {
    // Ignoring it would answer a different question from the one the URL asks, and the caller would never know.
    const response = await route.GET(request('/api/v1/search?q=x&trust=vibes'))

    expect(response.status).toBe(400)
  })

  it('asks the catalogue for everything but one category', async () => {
    const asked: unknown[] = []
    stubHub({
      search: (query) => {
        asked.push(query)
        return Promise.resolve({ listings: [], total: 0, nextOffset: null })
      }
    })
    await route.GET(request('/api/v1/search?sort=recent&except=games'))

    expect(asked).toEqual([{ q: '', sort: 'recent', except: 'games' }])
  })

  it.each(['game', 'Games', 'chartreuse', ''])(
    'answers 400 for a category to leave out that is not one: “%s”',
    async (except) => {
      // Ignored, it would answer with every game, and the caller would believe they were left out.
      expect((await route.GET(request(`/api/v1/search?sort=recent&except=${except}`))).status).toBe(400)
    }
  )

  it('takes Feather and LiveContainer as stores', () => {
    expect(searchQueryFrom(new URLSearchParams('store=feather')).success).toBe(true)
    expect(searchQueryFrom(new URLSearchParams('store=livecontainer')).success).toBe(true)
  })

  it('answers 400 for a store that does not exist', async () => {
    expect((await route.GET(request('/api/v1/search?store=altstore'))).status).toBe(400)
  })

  it('answers the catalogue for no query, so the Apps tab is never empty', async () => {
    // §19.7 and decision 5 of the milestone 4b plan: an absent or empty `q` is the whole catalogue under `sort`,
    // through this same handler, rather than a refusal or a second endpoint.
    const searched: string[] = []
    stubHub({
      search: (query) => {
        searched.push(query.q)
        return Promise.resolve({ listings: [], total: 0, nextOffset: null })
      }
    })

    expect((await route.GET(request('/api/v1/search'))).status).toBe(200)
    expect((await route.GET(request('/api/v1/search?q='))).status).toBe(200)
    expect(searched).toEqual(['', ''])
  })

  it('still refuses a malformed limit, so an empty query is not a licence to skip validation', async () => {
    expect((await route.GET(request('/api/v1/search?limit=lots'))).status).toBe(400)
  })

  it('is kept by the edge until the next deployment, by its full address', async () => {
    // §7.2: the snapshot it reads changes only with a deployment (ADR 0048).
    const response = await route.GET(request('/api/v1/search?q=delta'))

    expect(response.headers.get('cache-control')).toBe('public, s-maxage=31536000, stale-while-revalidate=86400')
  })

  it('allows any origin, because the API is public', async () => {
    const response = await route.GET(request('/api/v1/search?q=delta'))

    expect(response.headers.get('access-control-allow-origin')).toBe('*')
  })

  it('answers the shape it publishes', async () => {
    const body = await json(await route.GET(request('/api/v1/search?q=delta')))

    expect(() => searchResponseSchema.parse(body)).not.toThrow()
    expect(z.object({ total: z.number() }).parse(body).total).toBe(1)
  })

  it('returns an offset that pages, and null at the end', async () => {
    stubHub({
      search: async (query) => ({
        listings: [],
        total: 100,
        nextOffset: (query.offset ?? 0) + (query.limit ?? 50) < 100 ? (query.offset ?? 0) + (query.limit ?? 50) : null
      })
    })

    const first = await json(await route.GET(request('/api/v1/search?q=a&limit=2')))
    const last = await json(await route.GET(request('/api/v1/search?q=a&limit=2&offset=98')))

    expect(searchResponseSchema.parse(first).nextOffset).toBe(2)
    expect(searchResponseSchema.parse(last).nextOffset).toBeNull()
  })

  it('answers an empty catalogue with an empty page rather than an error', async () => {
    stubHub(EMPTY)
    const response = await route.GET(request('/api/v1/search?q=delta'))

    expect(response.status).toBe(200)
    expect(searchResponseSchema.parse(await json(response)).results).toEqual([])
  })
})

describe('the line under the name', () => {
  it('publishes the subtitle, the developer, the beta flag and the colour, so a row is a lockup', async () => {
    // Review pass, 2026-09-04: browse rows had no second line because the endpoint published only the name.
    const body = await json(await route.GET(request('/api/v1/search?q=delta')))
    const first = z.object({ results: z.array(z.record(z.string(), z.unknown())) }).parse(body).results[0]

    expect(first?.['subtitle']).toBe('Classic games, one app')
    expect(first?.['developer']).toBe('Riley Testut')
    expect(first?.['beta']).toBe(false)
    expect(typeof first?.['tint']).toBe('string')
  })
})

describe("a listing's labels", () => {
  it('publishes them, because a search result is a lockup and a lockup shows its labels', async () => {
    const listing: Listing = { ...DELTA, app: { ...DELTA.app, labels: ['tweaked', 'beta'] } }
    stubHub({ search: () => Promise.resolve({ listings: [listing], total: 1, nextOffset: null }) })

    const body = searchResponseSchema.parse(await json(await route.GET(request('/api/v1/search?q=delta'))))

    expect(body.results[0]?.labels).toEqual(['tweaked', 'beta'])
  })
})

describe("a listing's screenshots", () => {
  interface Body {
    results: { bundleId: string; screenshots: { url: string; device?: string }[] }[]
  }

  it("carries the phone's, so a search card can show them, and leaves the tablet's out when the phone has any", async () => {
    const body = (await json(await route.GET(request('/api/v1/search?q=delta')))) as Body

    const delta = body.results.find((result) => result.bundleId === DELTA.app.bundleId)
    expect(delta?.screenshots.map((shot) => shot.url)).toEqual([
      'https://raw.githubusercontent.com/example/altsource/main/delta-1.png',
      'https://raw.githubusercontent.com/example/altsource/main/delta-2.png'
    ])
  })

  it('carries at most three, because a card shows three', async () => {
    const shot = { url: 'https://example.invalid/s.png', device: 'iphone' as const }
    stubHub({
      search: () =>
        Promise.resolve({
          listings: [{ ...DELTA, app: { ...DELTA.app, screenshots: [shot, shot, shot, shot, shot] } }],
          total: 1,
          nextOffset: null
        })
    })

    const body = (await json(await route.GET(request('/api/v1/search?q=delta')))) as Body

    expect(body.results[0]?.screenshots).toHaveLength(3)
  })

  it("carries the tablet's when those are all the publisher sent", async () => {
    stubHub({
      search: () =>
        Promise.resolve({
          listings: [
            {
              ...DELTA,
              app: { ...DELTA.app, screenshots: [{ url: 'https://example.invalid/pad.png', device: 'ipad' as const }] }
            }
          ],
          total: 1,
          nextOffset: null
        })
    })

    const body = (await json(await route.GET(request('/api/v1/search?q=delta')))) as Body

    expect(body.results[0]?.screenshots).toEqual([{ url: 'https://example.invalid/pad.png', device: 'ipad' }])
  })
})

describe('what a search answers beside its apps', () => {
  it('says whether the match was loose, and answers with the apps either way', async () => {
    const search = (isLoose: boolean) => () =>
      Promise.resolve({ listings: [DELTA], total: 1, nextOffset: null, ...(isLoose ? { isLoose: true as const } : {}) })
    const answers = []
    for (const isLoose of [false, true]) {
      stubHub({ search: search(isLoose) })
      answers.push(searchResponseSchema.parse(await json(await route.GET(request('/api/v1/search?q=delda')))))
    }

    expect(answers.map((answer) => [answer.loose, answer.results.length])).toEqual([
      [false, 1],
      [true, 1]
    ])
  })

  it('answers with the sources that matched, and none where none was asked for', async () => {
    stubHub({
      search: () => Promise.resolve({ listings: [], total: 0, nextOffset: null, sources: [STIX], sourcesTotal: 3 })
    })
    const found = searchResponseSchema.parse(await json(await route.GET(request('/api/v1/search?q=stix'))))
    expect(found.sources.map((source) => source.slug)).toEqual(['stix'])
    expect(found.sourcesTotal).toBe(3)

    resetHub()
    const without = searchResponseSchema.parse(await json(await route.GET(request('/api/v1/search?q=delta'))))
    expect(without).toMatchObject({ sources: [], sourcesTotal: 0 })
  })
})
