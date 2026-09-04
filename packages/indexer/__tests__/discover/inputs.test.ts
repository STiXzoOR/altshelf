import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'
import type { Origin } from '@altshelf/registry/schema'
import type { InputDeps } from '../../src/discover/inputs.ts'
import { blockedUpstream, INPUTS } from '../../src/discover/inputs.ts'
import { fetchFeed } from '../../src/fetcher.ts'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const fixtures = join(import.meta.dirname, '../fixtures/discover')
const fixture = (name: string): string => readFileSync(join(fixtures, name), 'utf8')

const publicLookup = async () => ['93.184.216.34']

const GITHUB = 'https://api.github.com'
const RAW = 'https://raw.githubusercontent.com'
const CDN = 'https://cdn.altstore.io/file/altstore/altstore'

/** The URLs each input asks for, and the recorded body each one answers with. */
const RESPONSES: Record<Origin, Record<string, string>> = {
  'altstore-classic-trusted': { [`${CDN}/sources.json`]: fixture('altstore-classic-trusted.json') },
  'altstore-pal-trusted': { [`${CDN}/marketplace-sources.json`]: fixture('altstore-pal-trusted.json') },
  'altstore-pal-collections': { [`${CDN}/recommended-sources.json`]: fixture('altstore-pal-collections.json') },
  'explore-directory': {
    'https://explore.alt.store/api/v1/directory?local=true&limit=80&offset=0': fixture('explore-directory.json'),
    'https://explore.alt.store/api/v1/directory?local=true&limit=80&offset=80': '[]'
  },
  'sidestore-default': { 'https://sidestore.io/default-sources/': fixture('sidestore-default.json') },
  'awesome-altstore': {
    [`${RAW}/victordedomenico/awesome-altstore/main/README.md`]: fixture('awesome-altstore.md')
  },
  'github-topic': {
    [`${GITHUB}/search/repositories?q=topic%3Aaltstore-source&per_page=100`]: fixture('github-topic-search.json'),
    [`${GITHUB}/search/repositories?q=topic%3Aaltstore&per_page=100`]: '{"total_count":0,"items":[]}',
    [`${GITHUB}/search/repositories?q=topic%3Asidestore&per_page=100`]: '{"total_count":0,"items":[]}',
    [`${GITHUB}/search/repositories?q=topic%3Aaltsource&per_page=100`]: '{"total_count":0,"items":[]}',
    [`${GITHUB}/repos/Balackburn/Apollo/readme`]: fixture('github-topic-readme.md'),
    [`${GITHUB}/repos/Balackburn/Apollo/contents/`]: fixture('github-topic-contents.json')
  },
  'github-code-search': {
    [`${GITHUB}/search/code?q=bundleIdentifier+localizedDescription+downloadURL+iconURL+extension%3Ajson&per_page=100`]:
      fixture('github-code-search.json'),
    [`${RAW}/spotiflacapp/SpotiFLAC-Mobile/HEAD/apps.json`]: fixture('github-code-search-feed.json'),
    [`${RAW}/example/noise/HEAD/package.json`]: '{"name":"noise","version":"1.0.0"}'
  },
  submission: {},
  seed: {},
  ipasearch: {},
  zeejb: {},
  'luh-99': {},
  'altsource-viewer': {},
  onejailbreak: {},
  'altstore-io': {},
  idevicecentral: {},
  'sidestore-docs': {}
}

/** What each fixture obviously contains, in the order the input reads it. */
const EXPECTED: Partial<Record<Origin, string[]>> = {
  'altstore-classic-trusted': ['https://altstore.oatmealdome.me', 'https://alt.getutm.app'],
  'altstore-pal-trusted': [
    'https://vvpapps.b-cdn.net/source.json',
    'https://appfair.net/altstore.json',
    'https://peopledrop.app/apps.json'
  ],
  'altstore-pal-collections': [
    'https://content-download-egs.distro.on.epicgames.com/iOS/altstore/source.json',
    'https://dl.strem.io/apple/altstore/source.json'
  ],
  'explore-directory': [
    'https://raw.githubusercontent.com/Decryptu/pokerecomp/main/.github/altstore/source.json',
    'https://partyknights.app/source'
  ],
  'sidestore-default': ['https://community-apps.sidestore.io/sidecommunity.json', 'https://stikdebug.xyz/index.json'],
  'awesome-altstore': [
    'https://adp.salupovteam.com/altrepo.json',
    'https://aio.zxcvbn.fyi/r/repo.altstore.json',
    'https://alt.crystall1ne.dev'
  ],
  'github-topic': ['https://raw.githubusercontent.com/Balackburn/Apollo/refs/heads/main/apps.json'],
  'github-code-search': ['https://raw.githubusercontent.com/spotiflacapp/SpotiFLAC-Mobile/HEAD/apps.json']
}

/** A body that is the wrong shape for every input: JSON without the arrays, and not Markdown either. */
const MALFORMED = '{"unexpected": true, "trusted": "nope", "items": 7}'

/**
 * One handler per path, answering by the full URL.
 *
 * MSW matches on the path and ignores the query, and four topic searches share `/search/repositories`; branching on
 * `request.url` inside the handler is what lets each query get its own recorded answer.
 */
function serve(responses: Record<string, string>): void {
  const paths = new Set(Object.keys(responses).map((url) => url.split('?')[0] ?? url))
  server.use(
    ...[...paths].map((path) =>
      http.get(path, ({ request }) => {
        const body = responses[request.url]
        return body === undefined
          ? HttpResponse.text('', { status: 404 })
          : HttpResponse.text(body, { headers: { 'content-type': 'application/json' } })
      })
    )
  )
}

const deps = (): InputDeps => ({
  fetchFeed: (url, headers) => fetchFeed(url, { lookup: publicLookup, ...(headers === undefined ? {} : { headers }) }),
  githubToken: 'ghs_test'
})

describe.each(INPUTS)('$label', (input) => {
  it('extracts every feed URL its fixture contains', async () => {
    serve(RESPONSES[input.origin])
    const candidates = await input.collect(deps())
    expect(candidates.map((candidate) => candidate.url)).toEqual(EXPECTED[input.origin])
  })

  it('skips a malformed entry rather than failing the run', async () => {
    serve(Object.fromEntries(Object.keys(RESPONSES[input.origin]).map((url) => [url, MALFORMED])))
    expect(await input.collect(deps())).toEqual([])
  })

  it('yields nothing from an empty response, and does not throw', async () => {
    serve(Object.fromEntries(Object.keys(RESPONSES[input.origin]).map((url) => [url, ''])))
    expect(await input.collect(deps())).toEqual([])
  })

  it('tags everything it finds with its own origin', async () => {
    serve(RESPONSES[input.origin])
    const candidates = await input.collect(deps())
    expect(candidates.length).toBeGreaterThan(0)
    expect(candidates.every((candidate) => candidate.origins.includes(input.origin))).toBe(true)
  })
})

describe('the GitHub inputs', () => {
  it('send the installation token, so search is allowed and the rate limit is the App’s', async () => {
    const authorizations: (string | null)[] = []
    server.use(
      http.get(`${GITHUB}/*`, ({ request }) => {
        authorizations.push(request.headers.get('authorization'))
        return HttpResponse.json({ total_count: 0, items: [] })
      })
    )
    for (const input of INPUTS.filter((candidate) => candidate.origin.startsWith('github-'))) {
      await input.collect(deps())
    }
    expect(authorizations.length).toBeGreaterThan(0)
    expect(authorizations.every((value) => value === 'Bearer ghs_test')).toBe(true)
  })

  it('keeps a code-search hit only when it is not in a fork and parses as a feed with an app', async () => {
    serve(RESPONSES['github-code-search'])
    const input = INPUTS.find((candidate) => candidate.origin === 'github-code-search')
    const candidates = await input!.collect(deps())
    expect(candidates.map((candidate) => candidate.url)).toEqual(EXPECTED['github-code-search'])
  })
})

describe('blockedUpstream', () => {
  it('reads the blocked arrays of the AltStore and SideStore lists when they carry one', async () => {
    // §11.2. None of the three lists carries a `blocked` array today, so this is the shape the sync waits for.
    serve({
      [`${CDN}/sources.json`]: '{"blocked":[{"sourceURL":"https://bad.example/source.json"}]}',
      [`${CDN}/marketplace-sources.json`]: '{"blocked":[{"identifier":"worse.example/apps.json"}]}',
      'https://sidestore.io/default-sources/': '{"default":[]}'
    })
    expect(await blockedUpstream(deps())).toEqual([
      'https://bad.example/source.json',
      'https://worse.example/apps.json'
    ])
  })

  it('yields nothing from lists without one, or from a list that is down', async () => {
    serve({
      [`${CDN}/sources.json`]: MALFORMED,
      [`${CDN}/marketplace-sources.json`]: '',
      'https://sidestore.io/default-sources/': '{"default":[]}'
    })
    expect(await blockedUpstream(deps())).toEqual([])
  })
})

it('covers every input §11.1 names', () => {
  expect(INPUTS.map((input) => input.origin).toSorted()).toEqual(
    [
      'altstore-classic-trusted',
      'altstore-pal-trusted',
      'altstore-pal-collections',
      'explore-directory',
      'sidestore-default',
      'awesome-altstore',
      'github-topic',
      'github-code-search'
    ].toSorted()
  )
})
