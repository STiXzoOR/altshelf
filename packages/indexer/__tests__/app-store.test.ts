import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import { lookupAppStore } from '../src/app-store.ts'
import { fetchFeed as realFetchFeed } from '../src/fetcher.ts'

const LOOKUP = 'https://itunes.apple.com/lookup'
const server = setupServer()

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

/** The real fetcher, with a name that resolves to an ordinary public address without asking a resolver. */
const fetchFeed = (url: string) => realFetchFeed(url, { lookup: async () => ['93.184.216.34'] })

const software = (bundleId: string, primaryGenreName: string, artistName: string) => ({
  kind: 'software',
  bundleId,
  primaryGenreName,
  artistName
})

const batchOf = (request: Request): string[] => new URL(request.url).searchParams.get('bundleId')?.split(',') ?? []

describe('lookupAppStore', () => {
  it('asks in batches of a hundred', async () => {
    const seen: string[][] = []
    server.use(
      http.get(LOOKUP, ({ request }) => {
        seen.push(batchOf(request))
        return HttpResponse.json({ resultCount: 0, results: [] })
      })
    )

    await lookupAppStore(
      Array.from({ length: 250 }, (_, index) => `com.example.a${index}`),
      { fetchFeed, pauseMs: 0 }
    )

    expect(seen.map((batch) => batch.length)).toEqual([100, 100, 50])
  })

  it('asks the American store about software', async () => {
    let asked: URLSearchParams | undefined
    server.use(
      http.get(LOOKUP, ({ request }) => {
        asked = new URL(request.url).searchParams
        return HttpResponse.json({ resultCount: 0, results: [] })
      })
    )

    await lookupAppStore(['com.example.a'], { fetchFeed, pauseMs: 0 })

    expect(asked?.get('entity')).toBe('software')
    expect(asked?.get('country')).toBe('us')
  })

  it('reads the genre and the artist of what it asked about, and nothing else', async () => {
    server.use(
      http.get(LOOKUP, () =>
        HttpResponse.json({
          resultCount: 3,
          results: [
            software('com.google.ios.youtube', 'Photo & Video', 'Google'),
            software('com.spotify.client', 'Music', 'Spotify'),
            software('com.nobody.asked', 'Games', 'Nobody')
          ]
        })
      )
    )

    expect(await lookupAppStore(['com.google.ios.youtube', 'com.spotify.client'], { fetchFeed, pauseMs: 0 })).toEqual(
      new Map([
        ['com.google.ios.youtube', { genre: 'Photo & Video', artist: 'Google' }],
        ['com.spotify.client', { genre: 'Music', artist: 'Spotify' }]
      ])
    )
  })

  // The snapshot of 2026-12-23 holds over a hundred ids like these, among them " com.spotify.client". The App Store
  // itself ignores case: asked for `com.Spotify.Client`, it answers with `com.spotify.client`.
  it('recognises an id a feed wrote with a stray space or another case, and asks about it once', async () => {
    const seen: string[][] = []
    server.use(
      http.get(LOOKUP, ({ request }) => {
        seen.push(batchOf(request))
        return HttpResponse.json({ resultCount: 1, results: [software('com.spotify.client', 'Music', 'Spotify')] })
      })
    )
    const spotify = { genre: 'Music', artist: 'Spotify' }

    expect(await lookupAppStore([' com.spotify.client', 'com.Spotify.Client'], { fetchFeed, pauseMs: 0 })).toEqual(
      new Map([
        [' com.spotify.client', spotify],
        ['com.Spotify.Client', spotify]
      ])
    )
    expect(seen).toEqual([['com.spotify.client']])
  })

  it('answers null for an app the App Store does not have', async () => {
    server.use(http.get(LOOKUP, () => HttpResponse.json({ resultCount: 0, results: [] })))

    expect(await lookupAppStore(['com.sideload.only'], { fetchFeed, pauseMs: 0 })).toEqual(
      new Map([['com.sideload.only', null]])
    )
  })

  // A comma inside an id would split it into two questions, and no App Store id has anything but these characters.
  it('answers null without asking for an id that could not be one of the App Store’s', async () => {
    expect(await lookupAppStore(['cypwn.AppStore++_TS.1.0.3', 'com.a,com.b'], { fetchFeed, pauseMs: 0 })).toEqual(
      new Map([
        ['cypwn.AppStore++_TS.1.0.3', null],
        ['com.a,com.b', null]
      ])
    )
  })

  it.each([
    ['a refusal', () => new HttpResponse(null, { status: 500 })],
    ['a body that is not JSON', () => HttpResponse.text('<html>')],
    ['JSON that is not an answer', () => HttpResponse.json({ errorMessage: 'no' })]
  ])('leaves a batch out of the answer after %s, so it is asked about again', async (_, respond) => {
    server.use(http.get(LOOKUP, respond))
    expect(await lookupAppStore(['com.example.a'], { fetchFeed, pauseMs: 0 })).toEqual(new Map())
  })

  it('carries on to the next batch after one that failed', async () => {
    let calls = 0
    server.use(
      http.get(LOOKUP, () => {
        calls += 1
        return calls === 1
          ? new HttpResponse(null, { status: 403 })
          : HttpResponse.json({ resultCount: 1, results: [software('com.example.a100', 'Games', 'Someone')] })
      })
    )

    const answers = await lookupAppStore(
      Array.from({ length: 101 }, (_, index) => `com.example.a${index}`),
      { fetchFeed, pauseMs: 0 }
    )

    expect(answers).toEqual(new Map([['com.example.a100', { genre: 'Games', artist: 'Someone' }]]))
  })

  it('waits between one request and the next', async () => {
    const at: number[] = []
    server.use(
      http.get(LOOKUP, () => {
        at.push(performance.now())
        return HttpResponse.json({ resultCount: 0, results: [] })
      })
    )

    await lookupAppStore(
      Array.from({ length: 101 }, (_, index) => `com.example.a${index}`),
      { fetchFeed, pauseMs: 100 }
    )

    expect((at[1] ?? 0) - (at[0] ?? 0)).toBeGreaterThan(90)
  })
})
