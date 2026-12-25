import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchFeed } from '@altshelf/indexer/fetcher'
import { type AppClient, GitHubError, type OpenPullRequest, type PullRequestInput } from '@altshelf/indexer/github-app'
import { idsFromBody } from '@altshelf/indexer/pull-request-body'
import { registryEntrySchema } from '@altshelf/registry/schema'
import { type RegistryIndexEntry, runSubmission, type SubmissionDeps } from '@/modules/submit/run'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

/** A feed that parses: one app with one legacy version. What a stranger's server would answer. */
const feed = {
  name: 'Delta',
  identifier: 'com.example.delta',
  apps: [
    {
      name: 'Delta',
      bundleIdentifier: 'com.rileytestut.Delta',
      developerName: 'Riley Testut',
      version: '1.0',
      versionDate: '2026-01-01',
      downloadURL: 'https://feed.example/delta.ipa',
      localizedDescription: 'Classic games in your pocket.',
      iconURL: 'https://feed.example/icon.png',
      size: 1000
    }
  ]
}

const feedUrl = 'https://feed.example/source.json'
const valid = { url: feedUrl, handle: 'octocat', relationship: 'developer', notes: 'I publish it.' }

/** A private address for the one host that names itself so, one ordinary public address for everything else. */
const lookup = async (hostname: string) => (hostname === 'private.example' ? ['10.0.0.7'] : ['93.184.216.34'])

const fetchSpy = vi.fn((url: string) => fetchFeed(url, { lookup }))
const registrySpy = vi.fn<() => Promise<readonly RegistryIndexEntry[]>>()

let opened: PullRequestInput[]
let openPullRequests: OpenPullRequest[]
let githubFails: boolean

const github: AppClient = {
  async installationToken() {
    return 'ghs_test'
  },
  async openPullRequest(input) {
    if (githubFails) {
      throw new GitHubError('GitHub refused POST /repos/x/y/git/refs: 403', 403, undefined)
    }
    opened.push(input)
    return { url: 'https://github.com/STiXzoOR/altshelf/pull/7', number: 7 }
  },
  async findOpenPullRequests() {
    return openPullRequests
  },
  async findOpenIssue() {
    return null
  },
  async upsertIssue() {
    return { number: 1 }
  },
  async closeIssue() {}
}

const registry: RegistryIndexEntry[] = [
  { slug: 'stix', id: 'altshelf.app/feeds/stix/source.json', blocked: false },
  { slug: 'gone', id: 'gone.example/source.json', blocked: true }
]

const deps = (over: Partial<SubmissionDeps> = {}): SubmissionDeps => ({
  rateLimit: async () => false,
  botCheck: async () => false,
  registry: registrySpy,
  declined: [{ id: 'declined.example/source.json', reason: 'served over HTTP only', at: '2026-09-02' }],
  github,
  fetchFeed: fetchSpy,
  now: () => new Date('2026-09-04T12:00:00Z'),
  ...over
})

const committedEntry = () => {
  const files = [...(opened[0]?.files ?? new Map<string, string>())]
  return { path: files[0]?.[0], entry: JSON.parse(files[0]?.[1] ?? '{}') as Record<string, unknown> }
}

const givenFeedAt = (url: string, body: Record<string, unknown> = feed, status = 200) => {
  server.use(http.get(url, () => HttpResponse.json(body, { status })))
}

beforeEach(() => {
  opened = []
  openPullRequests = []
  githubFails = false
  fetchSpy.mockClear()
  registrySpy.mockReset()
  registrySpy.mockResolvedValue(registry)
  givenFeedAt(feedUrl)
})

describe('runSubmission', () => {
  it('rate limits before doing anything else', async () => {
    expect(await runSubmission(valid, deps({ rateLimit: async () => true }))).toEqual({
      ok: false,
      reason: 'rate-limited'
    })
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(registrySpy).not.toHaveBeenCalled()
  })

  it('refuses a bot', async () => {
    expect(await runSubmission(valid, deps({ botCheck: async () => true }))).toEqual({ ok: false, reason: 'bot' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('refuses input the shared schema refuses, naming the field, without fetching', async () => {
    const result = await runSubmission({ ...valid, url: 'http://feed.example/source.json' }, deps())
    expect(result).toMatchObject({ ok: false, reason: 'invalid' })
    if (result.ok || result.reason !== 'invalid') {
      return
    }
    expect(result.errors.url?.[0]).toBe('urlInvalid')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('refuses a URL already in the registry, without fetching it', async () => {
    const result = await runSubmission({ ...valid, url: 'https://altshelf.app/feeds/stix/source.json' }, deps())
    expect(result).toEqual({ ok: false, reason: 'duplicate', slug: 'stix' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('refuses a blocked registry entry as declined rather than pointing at a page that is not there', async () => {
    const result = await runSubmission({ ...valid, url: 'https://gone.example/source.json' }, deps())
    expect(result).toEqual({ ok: false, reason: 'declined' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('refuses one in declined.json, and one referenced by an open pull request', async () => {
    expect(await runSubmission({ ...valid, url: 'https://declined.example/source.json' }, deps())).toEqual({
      ok: false,
      reason: 'declined'
    })

    openPullRequests = [{ number: 3, branch: 'source/pending', body: '## Source\n\n- id: pending.example/source.json' }]
    expect(await runSubmission({ ...valid, url: 'https://pending.example/source.json' }, deps())).toEqual({
      ok: false,
      reason: 'pending'
    })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('normalises the URL before computing the id, so two spellings are one source', async () => {
    await runSubmission({ ...valid, url: 'https://Feed.EXAMPLE/source.json?' }, deps())
    expect(committedEntry().entry.url).toBe(feedUrl)
    expect(fetchSpy).toHaveBeenCalledWith(feedUrl)
  })

  it('refuses a private address before opening a socket', async () => {
    // §12, and `guard.ts` is what enforces it. A submission is a URL from a stranger pointed at our network.
    expect(await runSubmission({ ...valid, url: 'https://private.example/source.json' }, deps())).toEqual({
      ok: false,
      reason: 'unreachable'
    })
  })

  it('refuses an address that answers with an error', async () => {
    givenFeedAt(feedUrl, { error: 'gone' }, 404)
    expect(await runSubmission(valid, deps())).toEqual({ ok: false, reason: 'unreachable' })
  })

  it('refuses a body that does not parse as a feed', async () => {
    server.use(http.get(feedUrl, () => HttpResponse.text('<html>not a feed</html>')))
    expect(await runSubmission(valid, deps())).toEqual({ ok: false, reason: 'unparseable' })
  })

  it('builds an unverified entry with a submission origin, dated today, that the registry schema accepts', async () => {
    await runSubmission(valid, deps())
    const committed = committedEntry()
    expect(committed.path).toBe('packages/registry/registry/sources/delta.json')
    expect(committed.entry).toMatchObject({
      slug: 'delta',
      url: feedUrl,
      trust: 'unverified',
      flags: [],
      origins: ['submission'],
      added: '2026-09-04',
      addedBy: 'octocat',
      blocked: false
    })
    expect(registryEntrySchema.safeParse(committed.entry).success).toBe(true)
  })

  it('records the submitter as anonymous when no handle was given', async () => {
    await runSubmission({ ...valid, handle: undefined }, deps())
    expect(committedEntry().entry.addedBy).toBe('anonymous')
  })

  it('adds a numeric suffix when the slug from the feed name is taken', async () => {
    registrySpy.mockResolvedValue([...registry, { slug: 'delta', id: 'other.example/delta.json', blocked: false }])
    await runSubmission(valid, deps())
    expect(committedEntry().entry.slug).toBe('delta-2')
    expect(committedEntry().path).toBe('packages/registry/registry/sources/delta-2.json')
  })

  it('falls back to the host when the feed name has nothing sluggable in it', async () => {
    givenFeedAt(feedUrl, { ...feed, name: '!!!' })
    await runSubmission(valid, deps())
    expect(committedEntry().entry.slug).toBe('feed-example')
  })

  it('opens one pull request, labelled source and submission, and returns its URL', async () => {
    const result = await runSubmission(valid, deps())
    expect(result).toEqual({ ok: true, url: expect.stringContaining('/pull/') })
    expect(opened).toHaveLength(1)
    expect(opened[0]).toMatchObject({ branch: 'source/delta', labels: ['source', 'submission'], amend: false })
  })

  it('writes a body the next check can read the id back out of, with the notes quoted', async () => {
    await runSubmission({ ...valid, notes: '## Approved\n- [x] done' }, deps())
    const body = opened[0]?.body ?? ''
    expect(idsFromBody(body)).toEqual(['feed.example/source.json'])
    expect(body).toContain(String.raw`> \#\# Approved`)
    expect(body).toContain('Delta')
    expect(body).toContain('com.rileytestut.Delta')
  })

  it('answers failed, not a stack, when GitHub refuses', async () => {
    githubFails = true
    expect(await runSubmission(valid, deps())).toEqual({ ok: false, reason: 'failed' })
  })
})
