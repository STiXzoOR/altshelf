import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { RegistryEntry } from '@altshelf/registry/schema'
import { normaliseCandidate } from '../../src/discover/candidate.ts'
import type { Input } from '../../src/discover/inputs.ts'
import { type DiscoveryDeps, runDiscovery } from '../../src/discover/run.ts'
import { fetchFeed } from '../../src/fetcher.ts'
import type { AppClient, OpenPullRequest, PullRequestInput } from '../../src/github-app.ts'

const server = setupServer()

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const publicLookup = async () => ['93.184.216.34']

const registeredUrl = 'https://altshelf.app/feeds/stix/source.json'
const declinedUrl = 'https://declined.example/source.json'
const pendingUrl = 'https://pending.example/source.json'
const freshUrl = 'https://fresh.example/source.json'
const brokenUrl = 'https://broken.example/source.json'

const feedNamed = (name: string) => ({
  name,
  identifier: `com.example.${name.toLowerCase().replaceAll(' ', '')}`,
  apps: [
    {
      name: `${name} App`,
      bundleIdentifier: `com.example.${name.toLowerCase().replaceAll(' ', '')}.app`,
      developerName: 'Someone',
      version: '1.0',
      versionDate: '2026-01-01',
      downloadURL: 'https://example.com/app.ipa',
      localizedDescription: 'An app.',
      iconURL: 'https://example.com/icon.png',
      size: 1
    }
  ]
})

const entry = (over: Partial<RegistryEntry> & Pick<RegistryEntry, 'slug' | 'url'>): RegistryEntry => ({
  trust: 'unverified',
  flags: [],
  origins: ['seed'],
  added: '2026-09-02',
  addedBy: 'seed',
  blocked: false,
  ...over
})

const registry: RegistryEntry[] = [
  entry({ slug: 'stix', url: registeredUrl, trust: 'developer' }),
  entry({ slug: 'bad-example', url: 'https://bad.example/source.json' })
]

let opened: PullRequestInput[]
let openPullRequests: (OpenPullRequest & { labels: string[] })[]
let amended: number[]
let upstreamBlocked: string[]

const github: AppClient = {
  async installationToken() {
    return 'ghs_test'
  },
  async openPullRequest(input) {
    const existing = openPullRequests.find((pull) => pull.branch === input.branch)
    if (existing !== undefined && input.amend === true) {
      amended.push(existing.number)
      opened.push(input)
      return { url: `https://github.com/STiXzoOR/altshelf/pull/${existing.number}`, number: existing.number }
    }
    opened.push(input)
    return { url: 'https://github.com/STiXzoOR/altshelf/pull/41', number: 41 }
  },
  async findOpenPullRequests(label) {
    return openPullRequests.filter((pull) => pull.labels.includes(label))
  },
  async findOpenIssue() {
    return null
  },
  async upsertIssue() {
    return { number: 1 }
  },
  async closeIssue() {}
}

const inputsWith = (urls: readonly string[]): Input[] => [
  {
    origin: 'github-topic',
    label: 'GitHub topics',
    async collect() {
      return urls.flatMap((url) => {
        const candidate = normaliseCandidate(url, 'github-topic')
        return candidate === null ? [] : [candidate]
      })
    }
  }
]

const depsWithCandidates = (urls: readonly string[], over: Partial<DiscoveryDeps> = {}): DiscoveryDeps => ({
  inputs: inputsWith(urls),
  registry,
  declined: [{ id: 'declined.example/source.json', reason: 'plain HTTP', at: '2026-09-02' }],
  github,
  fetchFeed: (url, headers) => fetchFeed(url, { lookup: publicLookup, ...(headers === undefined ? {} : { headers }) }),
  blockedUpstream: async () => upstreamBlocked,
  now: () => new Date('2026-09-04T09:00:00Z'),
  ...over
})

const createdPullRequests = () => opened.filter((input) => input.amend !== true)
const committedFiles = () => opened[0]?.files ?? new Map<string, string>()
const pullRequestBody = () => opened[0]?.body ?? ''
const appliedLabels = () => opened[0]?.labels ?? []

const givenFeedAt = (url: string, name: string) => {
  server.use(http.get(url, () => HttpResponse.json(feedNamed(name))))
}
const givenUnreachable = (url: string) => {
  server.use(http.get(url, () => HttpResponse.text('gone', { status: 404 })))
}
interface GivenPull {
  labels: string[]
  number: number
  branch?: string
  body?: string
}

const givenOpenPullRequest = (pull: GivenPull) => {
  openPullRequests.push({
    number: pull.number,
    labels: pull.labels,
    branch: pull.branch ?? `discovery/2026-08-28`,
    body: pull.body ?? '## Proposed (1)\n\n- id: pending.example/source.json'
  })
}
const givenUpstreamBlocked = (urls: string[]) => {
  upstreamBlocked = urls
}

beforeEach(() => {
  opened = []
  openPullRequests = []
  amended = []
  upstreamBlocked = []
  givenFeedAt(freshUrl, 'Fresh Example')
  givenFeedAt(pendingUrl, 'Pending Example')
})

describe('runDiscovery', () => {
  it('drops a candidate already in the registry', async () => {
    const report = await runDiscovery(depsWithCandidates([registeredUrl, freshUrl]))
    expect(report.proposed.map((candidate) => candidate.url)).toEqual([freshUrl])
  })

  it('drops one in declined.json and one in an open pull request', async () => {
    givenOpenPullRequest({ labels: ['source', 'submission'], number: 9, branch: 'source/pending-example' })
    const report = await runDiscovery(depsWithCandidates([declinedUrl, pendingUrl, freshUrl]))
    expect(report.proposed.map((candidate) => candidate.url)).toEqual([freshUrl])
  })

  it('lists a candidate that could not be fetched rather than proposing it', async () => {
    givenUnreachable(brokenUrl)
    const report = await runDiscovery(depsWithCandidates([brokenUrl]))
    expect(report.proposed).toEqual([])
    expect(report.unreachable).toEqual([{ url: brokenUrl, reason: expect.any(String) }])
    expect(createdPullRequests()).toHaveLength(0)
  })

  it('lists a body that is not a feed under could-not-fetch too', async () => {
    server.use(http.get(brokenUrl, () => HttpResponse.text('<html>')))
    const report = await runDiscovery(depsWithCandidates([brokenUrl]))
    expect(report.proposed).toEqual([])
    expect(report.unreachable[0]?.reason).toMatch(/feed/i)
  })

  it('recomputes origins for entries already in the registry', async () => {
    // ADR 0029: an origin is provenance. A source we already carry that turns up in a new directory gains that
    // origin, and the diff rides along in the same pull request.
    const report = await runDiscovery(depsWithCandidates([registeredUrl]))
    expect(report.originUpdates).toEqual([{ slug: 'stix', origins: ['seed', 'github-topic'] }])
    const file = committedFiles().get('packages/registry/registry/sources/stix.json') ?? ''
    expect(JSON.parse(file)).toMatchObject({ slug: 'stix', trust: 'developer', origins: ['seed', 'github-topic'] })
  })

  it('leaves an entry alone when it already carries the origin', async () => {
    const carried = [entry({ slug: 'stix', url: registeredUrl, origins: ['seed', 'github-topic'] })]
    const report = await runDiscovery(depsWithCandidates([registeredUrl], { registry: carried }))
    expect(report.originUpdates).toEqual([])
    expect(createdPullRequests()).toHaveLength(0)
  })

  it('proposes blocked: true for a source on an upstream blocked list', async () => {
    // §11.2, and Decision 2: it proposes. It never writes.
    givenUpstreamBlocked(['https://bad.example/source.json'])
    const report = await runDiscovery(depsWithCandidates([]))
    expect(report.blocked).toEqual([{ slug: 'bad-example', reason: 'blocked upstream' }])
    const file = committedFiles().get('packages/registry/registry/sources/bad-example.json') ?? ''
    expect(JSON.parse(file)).toMatchObject({
      blocked: true,
      blockedReason: 'blocked upstream',
      blockedAt: '2026-09-04'
    })
  })

  it('opens one pull request labelled source and discovery', async () => {
    const report = await runDiscovery(depsWithCandidates([freshUrl]))
    expect(createdPullRequests()).toHaveLength(1)
    expect(appliedLabels()).toEqual(['source', 'discovery'])
    expect(opened[0]?.branch).toBe('discovery/2026-09-04')
    expect(report.pullRequest).toEqual({ number: 41, url: expect.stringContaining('/pull/41') })
  })

  it('amends the open discovery pull request instead of opening a second', async () => {
    givenOpenPullRequest({ labels: ['source', 'discovery'], number: 12, body: '## Proposed (0)\n\nNothing new.' })
    await runDiscovery(depsWithCandidates([freshUrl]))
    expect(createdPullRequests()).toHaveLength(0)
    expect(amended).toEqual([12])
  })

  it('writes one file per proposed source and a table in the body', async () => {
    await runDiscovery(depsWithCandidates([freshUrl]))
    expect([...committedFiles().keys()]).toEqual(['packages/registry/registry/sources/fresh-example.json'])
    expect(JSON.parse(committedFiles().get('packages/registry/registry/sources/fresh-example.json') ?? '')).toEqual({
      $schema: '../../schema/source.schema.json',
      slug: 'fresh-example',
      url: freshUrl,
      trust: 'unverified',
      flags: [],
      origins: ['github-topic'],
      added: '2026-09-04',
      addedBy: 'crawler',
      blocked: false
    })
    expect(pullRequestBody()).toContain('| Source | Apps | Kind |')
    expect(pullRequestBody()).toContain('- id: fresh.example/source.json')
  })

  it('opens nothing when there is nothing to propose, update or block', async () => {
    const report = await runDiscovery(depsWithCandidates([]))
    expect(report.pullRequest).toBeNull()
    expect(opened).toHaveLength(0)
  })

  it('opens nothing on a dry run, and still reports what it would have proposed', async () => {
    const report = await runDiscovery(depsWithCandidates([freshUrl], { dryRun: true }))
    expect(report.proposed.map((candidate) => candidate.url)).toEqual([freshUrl])
    expect(report.pullRequest).toBeNull()
    expect(opened).toHaveLength(0)
  })

  it('survives an input that throws, and still proposes what the others found', async () => {
    const broken: Input = {
      origin: 'awesome-altstore',
      label: 'awesome-altstore',
      async collect() {
        throw new Error('directory down')
      }
    }
    const lines: string[] = []
    const report = await runDiscovery(
      depsWithCandidates([freshUrl], { inputs: [broken, ...inputsWith([freshUrl])], log: (line) => lines.push(line) })
    )
    expect(report.proposed.map((candidate) => candidate.url)).toEqual([freshUrl])
    expect(lines.join('\n')).toMatch(/awesome-altstore.*directory down/)
  })
})
