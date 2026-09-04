import { delay, http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { fetchFeed } from '../src/fetcher.ts'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

/** Every hostname resolves to one ordinary public address unless a test says otherwise. */
const publicLookup = async () => ['93.184.216.34']

describe('fetchFeed', () => {
  it('returns the body, its hash and its validators', async () => {
    server.use(
      http.get('https://feed.example/source.json', () =>
        HttpResponse.text('{"apps":[]}', {
          headers: { etag: 'W/"abc"', 'last-modified': 'Tue, 02 Sep 2026 00:00:00 GMT' }
        })
      )
    )

    const outcome = await fetchFeed('https://feed.example/source.json', { lookup: publicLookup })

    expect(outcome.status).toBe('ok')
    if (outcome.status !== 'ok') {
      return
    }
    expect(new TextDecoder().decode(outcome.bytes)).toBe('{"apps":[]}')
    expect(outcome.etag).toBe('W/"abc"')
    expect(outcome.lastModified).toBe('Tue, 02 Sep 2026 00:00:00 GMT')
    expect(outcome.contentHash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('hashes the body, so an unchanged feed with no validators can still be recognised', async () => {
    server.use(http.get('https://feed.example/a.json', () => HttpResponse.text('same')))
    server.use(http.get('https://feed.example/b.json', () => HttpResponse.text('same')))

    const first = await fetchFeed('https://feed.example/a.json', { lookup: publicLookup })
    const second = await fetchFeed('https://feed.example/b.json', { lookup: publicLookup })

    expect(first.status === 'ok' && second.status === 'ok' && first.contentHash === second.contentHash).toBe(true)
  })

  it('sends the headers a caller adds, and never lets one replace the User-Agent', async () => {
    // The crawler reads GitHub's API through this fetcher with an installation token; the identity stays ours.
    const seen: { headers: Headers | null } = { headers: null }
    server.use(
      http.get('https://api.example/feed', ({ request }) => {
        seen.headers = request.headers
        return HttpResponse.text('{}')
      })
    )

    await fetchFeed('https://api.example/feed', {
      lookup: publicLookup,
      version: '1.2.3',
      headers: { authorization: 'Bearer token', 'user-agent': 'impostor/1' }
    })

    expect(seen.headers?.get('authorization')).toBe('Bearer token')
    expect(seen.headers?.get('user-agent')).toBe('AltShelf/1.2.3 (+https://altshelf.app)')
  })

  it('sends the fixed User-Agent of spec section 12', async () => {
    let seen: string | null = null
    server.use(
      http.get('https://feed.example/source.json', ({ request }) => {
        seen = request.headers.get('user-agent')
        return HttpResponse.text('{}')
      })
    )

    await fetchFeed('https://feed.example/source.json', { lookup: publicLookup, version: '1.2.3' })

    expect(seen).toBe('AltShelf/1.2.3 (+https://altshelf.app)')
  })

  it('sends the stored validators and reports 304 as unchanged, without a body', async () => {
    let sent: Record<string, string | null> = {}
    server.use(
      http.get('https://feed.example/source.json', ({ request }) => {
        sent = {
          ifNoneMatch: request.headers.get('if-none-match'),
          ifModifiedSince: request.headers.get('if-modified-since')
        }
        return new HttpResponse(null, { status: 304 })
      })
    )

    const outcome = await fetchFeed('https://feed.example/source.json', {
      lookup: publicLookup,
      etag: 'W/"abc"',
      lastModified: 'Tue, 02 Sep 2026 00:00:00 GMT'
    })

    expect(sent.ifNoneMatch).toBe('W/"abc"')
    expect(sent.ifModifiedSince).toBe('Tue, 02 Sep 2026 00:00:00 GMT')
    expect(outcome.status).toBe('unchanged')
  })

  it('refuses a URL that is not HTTPS before it resolves anything', async () => {
    let resolved = false
    const outcome = await fetchFeed('http://feed.example/source.json', {
      lookup: async () => {
        resolved = true
        return ['93.184.216.34']
      }
    })

    expect(outcome.status === 'error' && outcome.reason).toBe('not-https')
    expect(resolved, 'no DNS lookup for a URL that was never eligible').toBe(false)
  })

  it('refuses a hostname that resolves to a private address', async () => {
    const outcome = await fetchFeed('https://internal.example/source.json', { lookup: async () => ['10.0.0.5'] })
    expect(outcome.status === 'error' && outcome.reason).toBe('refused-address')
  })

  it('refuses when any one of several answers is private, not just the first', async () => {
    const outcome = await fetchFeed('https://mixed.example/source.json', {
      lookup: async () => ['93.184.216.34', '169.254.169.254']
    })
    expect(outcome.status === 'error' && outcome.reason).toBe('refused-address')
  })

  it('re-checks the address after a redirect, which is the actual attack', async () => {
    server.use(
      http.get('https://public.example/source.json', () =>
        HttpResponse.text(null, { status: 302, headers: { location: 'https://metadata.example/latest' } })
      )
    )

    const outcome = await fetchFeed('https://public.example/source.json', {
      lookup: async (hostname: string) => (hostname === 'public.example' ? ['93.184.216.34'] : ['169.254.169.254'])
    })

    expect(outcome.status === 'error' && outcome.reason).toBe('refused-address')
  })

  it('refuses a redirect to a scheme that is not HTTPS', async () => {
    server.use(
      http.get('https://public.example/source.json', () =>
        HttpResponse.text(null, { status: 302, headers: { location: 'http://public.example/source.json' } })
      )
    )

    const outcome = await fetchFeed('https://public.example/source.json', { lookup: publicLookup })
    expect(outcome.status === 'error' && outcome.reason).toBe('not-https')
  })

  it('follows five redirects and refuses the sixth', async () => {
    for (let hop = 0; hop <= 6; hop += 1) {
      server.use(
        http.get(`https://hop.example/${hop}`, () =>
          HttpResponse.text(null, { status: 302, headers: { location: `https://hop.example/${hop + 1}` } })
        )
      )
    }

    const outcome = await fetchFeed('https://hop.example/0', { lookup: publicLookup })
    expect(outcome.status === 'error' && outcome.reason).toBe('too-many-redirects')
  })

  it('refuses a body over the cap', async () => {
    server.use(http.get('https://big.example/source.json', () => HttpResponse.text('x'.repeat(64))))

    const outcome = await fetchFeed('https://big.example/source.json', { lookup: publicLookup, maxBytes: 8 })

    expect(outcome.status === 'error' && outcome.reason).toBe('too-large')
  })

  it('times out rather than waiting on a slow source', async () => {
    server.use(
      http.get('https://slow.example/source.json', async () => {
        await delay(200)
        return HttpResponse.text('{}')
      })
    )

    const outcome = await fetchFeed('https://slow.example/source.json', { lookup: publicLookup, timeoutMs: 20 })
    expect(outcome.status === 'error' && outcome.reason).toBe('timeout')
  })

  it('reports an HTTP error status with the status on it', async () => {
    server.use(http.get('https://gone.example/source.json', () => new HttpResponse(null, { status: 404 })))

    const outcome = await fetchFeed('https://gone.example/source.json', { lookup: publicLookup })

    expect(outcome.status === 'error' && outcome.reason).toBe('http-error')
    expect(outcome.status === 'error' && outcome.httpStatus).toBe(404)
  })

  it('reports a DNS failure as its own reason, so health can tell it from a 500', async () => {
    const outcome = await fetchFeed('https://nowhere.example/source.json', {
      lookup: async () => {
        throw new Error('ENOTFOUND')
      }
    })
    expect(outcome.status === 'error' && outcome.reason).toBe('dns')
  })
})
