import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { generateKeyPairSync } from 'node:crypto'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { appClient, type PullRequestInput } from '../src/github-app.ts'

const API = 'https://api.github.com'
const OWNER = 'STiXzoOR'
const INSTALLATION_ID = '7891011'
const INSTALLATION_TOKEN = 'installation-token'
const DEFAULT_BRANCH = 'main'
const HEAD_SHA = 'head-commit-sha'
const BASE_TREE_SHA = 'base-tree-sha'
const NEW_TREE_SHA = 'new-tree-sha'
const NEW_COMMIT_SHA = 'new-commit-sha'
const NEW_PULL_NUMBER = 101
const NEW_ISSUE_NUMBER = 7

/**
 * A throwaway key, generated per run and never written down.
 *
 * The App's real key is a secret; a fixture key in the repository would be one more private key in a public place,
 * and every reviewer would have to prove to themselves that it is not the live one.
 */
const keyPair = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
})

const credentials = { appId: '1234', privateKey: keyPair.privateKey, installationId: INSTALLATION_ID }

const input: PullRequestInput = {
  branch: 'source/example',
  title: 'Add Example',
  body: 'A source proposed by a visitor.',
  labels: ['source'],
  files: new Map([['packages/registry/registry/sources/example.json', '{}']])
}

interface SeenRequest {
  method: string
  path: string
  authorization: string | null
}

interface SeenTreeEntry {
  path: string
  mode: string
  type: string
  sha: string | null
}

interface SeenPull {
  number: number
  branch: string
  body: string | null
  labels: string[]
}

interface SeenIssue {
  number: number
  title: string
  body: string | null
  pullRequest: boolean
}

let seen: SeenRequest[] = []
let treeEntries: SeenTreeEntry[] = []
let baseTrees: string[] = []
let blobs: string[] = []
let commitMessages: string[] = []
let createdRefs: { ref: string; sha: string }[] = []
let updatedRefs: { path: string; sha: string; force: boolean }[] = []
let openPulls: SeenPull[] = []
let createdPulls: Record<string, unknown>[] = []
let patchedPulls: Record<string, unknown>[] = []
let labelsApplied: string[] = []
let openIssues: SeenIssue[] = []
let createdIssues: Record<string, unknown>[] = []
let patchedIssues: Record<string, unknown>[] = []

/** The parsed request body. Every handler that records what the client sent reads it through here. */
const bodyOf = async <Body>(request: Request): Promise<Body> => (await request.json()) as Body

const pullPayload = (pull: SeenPull) => ({
  number: pull.number,
  body: pull.body,
  title: 'An open pull request',
  html_url: `https://github.com/${OWNER}/altshelf/pull/${pull.number}`,
  head: { ref: pull.branch },
  labels: pull.labels.map((name) => ({ name }))
})

const issuePayload = (issue: SeenIssue) => ({
  number: issue.number,
  title: issue.title,
  body: issue.body,
  ...(issue.pullRequest ? { pull_request: { url: `${API}/repos/${OWNER}/altshelf/pulls/${issue.number}` } } : {})
})

const handlers = [
  http.post(`${API}/app/installations/:installationId/access_tokens`, () =>
    HttpResponse.json({
      token: INSTALLATION_TOKEN,
      expires_at: new Date(Date.now() + 3_600_000).toISOString(),
      permissions: { contents: 'write', pull_requests: 'write' }
    })
  ),

  http.get(`${API}/repos/:owner/:repo`, () => HttpResponse.json({ default_branch: DEFAULT_BRANCH })),

  http.get(`${API}/repos/:owner/:repo/branches/:branch`, () =>
    HttpResponse.json({ commit: { sha: HEAD_SHA, commit: { tree: { sha: BASE_TREE_SHA } } } })
  ),

  http.post(`${API}/repos/:owner/:repo/git/blobs`, async ({ request }) => {
    const body = await bodyOf<{ content: string }>(request)
    blobs.push(body.content)
    return HttpResponse.json({ sha: `blob-${blobs.length}` }, { status: 201 })
  }),

  http.post(`${API}/repos/:owner/:repo/git/trees`, async ({ request }) => {
    const body = await bodyOf<{ base_tree: string; tree: SeenTreeEntry[] }>(request)
    baseTrees.push(body.base_tree)
    treeEntries.push(...body.tree)
    return HttpResponse.json({ sha: NEW_TREE_SHA }, { status: 201 })
  }),

  http.post(`${API}/repos/:owner/:repo/git/commits`, async ({ request }) => {
    const body = await bodyOf<{ message: string }>(request)
    commitMessages.push(body.message)
    return HttpResponse.json({ sha: NEW_COMMIT_SHA }, { status: 201 })
  }),

  http.post(`${API}/repos/:owner/:repo/git/refs`, async ({ request }) => {
    const body = await bodyOf<{ ref: string; sha: string }>(request)
    createdRefs.push(body)
    return HttpResponse.json({ ref: body.ref, object: { sha: body.sha } }, { status: 201 })
  }),

  http.patch(`${API}/repos/:owner/:repo/git/refs/*`, async ({ request }) => {
    const body = await bodyOf<{ sha: string; force?: boolean }>(request)
    updatedRefs.push({ path: new URL(request.url).pathname, sha: body.sha, force: body.force === true })
    return HttpResponse.json({ object: { sha: body.sha } })
  }),

  http.get(`${API}/repos/:owner/:repo/pulls`, ({ request }) => {
    const head = new URL(request.url).searchParams.get('head')
    const matching = head === null ? openPulls : openPulls.filter((pull) => head === `${OWNER}:${pull.branch}`)
    return HttpResponse.json(matching.map(pullPayload))
  }),

  http.post(`${API}/repos/:owner/:repo/pulls`, async ({ request }) => {
    createdPulls.push(await bodyOf<Record<string, unknown>>(request))
    return HttpResponse.json(
      { number: NEW_PULL_NUMBER, html_url: `https://github.com/${OWNER}/altshelf/pull/${NEW_PULL_NUMBER}` },
      { status: 201 }
    )
  }),

  http.patch(`${API}/repos/:owner/:repo/pulls/:number`, async ({ params, request }) => {
    const number = Number(params.number)
    patchedPulls.push({ number, ...(await bodyOf<Record<string, unknown>>(request)) })
    return HttpResponse.json({ number, html_url: `https://github.com/${OWNER}/altshelf/pull/${number}` })
  }),

  http.put(`${API}/repos/:owner/:repo/issues/:number/labels`, async ({ request }) => {
    const body = await bodyOf<{ labels: string[] }>(request)
    labelsApplied.push(...body.labels)
    return HttpResponse.json(body.labels.map((name) => ({ name })))
  }),

  http.get(`${API}/repos/:owner/:repo/issues`, () => HttpResponse.json(openIssues.map(issuePayload))),

  http.post(`${API}/repos/:owner/:repo/issues`, async ({ request }) => {
    createdIssues.push(await bodyOf<Record<string, unknown>>(request))
    return HttpResponse.json({ number: NEW_ISSUE_NUMBER }, { status: 201 })
  }),

  http.patch(`${API}/repos/:owner/:repo/issues/:number`, async ({ params, request }) => {
    const number = Number(params.number)
    patchedIssues.push({ number, ...(await bodyOf<Record<string, unknown>>(request)) })
    return HttpResponse.json({ number })
  })
]

const server = setupServer(...handlers)

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' })
  server.events.on('request:start', ({ request }) => {
    seen.push({
      method: request.method,
      path: new URL(request.url).pathname,
      authorization: request.headers.get('authorization')
    })
  })
})

beforeEach(() => {
  seen = []
  treeEntries = []
  baseTrees = []
  blobs = []
  commitMessages = []
  createdRefs = []
  updatedRefs = []
  openPulls = []
  createdPulls = []
  patchedPulls = []
  labelsApplied = []
  openIssues = []
  createdIssues = []
  patchedIssues = []
})

afterEach(() => server.resetHandlers())
afterAll(() => server.close())

const isTokenEndpoint = (request: SeenRequest) => request.path.endsWith('/access_tokens')

const seenPaths = () => seen.map((request) => request.path)

/** The authorization headers of the calls that mint the installation token, which is where the JWT appears. */
const seenAuthHeaders = () => seen.filter(isTokenEndpoint).map((request) => request.authorization)

/** Every distinct authorization the client sent on an ordinary call. */
const workAuthHeaders = () => [
  ...new Set(seen.filter((request) => !isTokenEndpoint(request)).map((request) => request.authorization))
]

const committedPaths = () => treeEntries.map((entry) => entry.path)
const committedEntries = () => treeEntries
const appliedLabels = () => labelsApplied
const createdPullRequests = () => createdPulls

interface GivenPull {
  branch: string
  number: number
  labels?: string[]
  body?: string | null
}

function givenOpenPullRequest(pull: GivenPull) {
  openPulls.push({
    number: pull.number,
    branch: pull.branch,
    body: pull.body ?? null,
    labels: pull.labels ?? ['source']
  })
}

interface GivenIssue {
  number: number
  title: string
  body?: string | null
  pullRequest?: boolean
}

function givenOpenIssue(issue: GivenIssue) {
  openIssues.push({
    number: issue.number,
    title: issue.title,
    body: issue.body ?? null,
    pullRequest: issue.pullRequest ?? false
  })
}

/** Everything under `/repos` answers with this status; the token endpoint keeps working so the failure is the call's. */
function givenGitHubReturns(status: number) {
  server.use(http.all(`${API}/repos/*`, () => HttpResponse.json({ message: 'Refused' }, { status })))
}

describe('the App client', () => {
  it('hands out the installation token for a caller that reads the API through the fetcher', async () => {
    // The crawler reads GitHub's search and contents endpoints through the indexer's fetcher, not through Octokit,
    // so it needs the token itself. It is the same cached token every other call uses.
    const client = appClient(credentials)
    expect(await client.installationToken()).toBe(INSTALLATION_TOKEN)
    expect(await client.installationToken()).toBe(INSTALLATION_TOKEN)
    expect(seenPaths().filter((path) => path.includes('/access_tokens'))).toHaveLength(1)
  })

  it('authenticates as the installation, not as a user', async () => {
    await appClient(credentials).openPullRequest(input)

    // Octokit sends the JSON Web Token with a lower-case scheme; HTTP schemes are case-insensitive.
    expect(seenAuthHeaders()).toEqual([expect.stringMatching(/^bearer /i)])
    expect(seenPaths()).toContain(`/app/installations/${INSTALLATION_ID}/access_tokens`)
    expect(workAuthHeaders()).toEqual([`token ${INSTALLATION_TOKEN}`])
  })

  it('creates the branch from the default branch head and commits every file', async () => {
    await appClient(credentials).openPullRequest({
      ...input,
      files: new Map([
        ['a.json', '{}'],
        ['b.json', '{}']
      ])
    })

    expect(committedPaths()).toEqual(['a.json', 'b.json'])
    expect(baseTrees).toEqual([BASE_TREE_SHA])
    expect(commitMessages).toEqual([input.title])
    expect(createdRefs).toEqual([{ ref: `refs/heads/${input.branch}`, sha: NEW_COMMIT_SHA }])
  })

  it('commits a removal as a tree entry with no blob, which is how a file is deleted', async () => {
    await appClient(credentials).openPullRequest({ ...input, files: new Map([['gone.json', '']]) })

    expect(committedEntries()).toEqual([{ path: 'gone.json', mode: '100644', type: 'blob', sha: null }])
    expect(blobs).toEqual([])
  })

  it('labels the pull request with everything it was given', async () => {
    await appClient(credentials).openPullRequest({ ...input, labels: ['source', 'submission'] })

    expect(appliedLabels()).toEqual(['source', 'submission'])
  })

  it('updates an existing pull request rather than opening a second one when amending', async () => {
    givenOpenPullRequest({ branch: 'discovery/2026-09-04', number: 42 })

    const result = await appClient(credentials).openPullRequest({
      ...input,
      branch: 'discovery/2026-09-04',
      amend: true
    })

    expect(result.number).toBe(42)
    expect(createdPullRequests()).toHaveLength(0)
    expect(createdRefs).toHaveLength(0)
    // The branch name keeps its slash: a percent-encoded one would address a ref that does not exist.
    expect(updatedRefs).toEqual([
      { path: `/repos/${OWNER}/altshelf/git/refs/heads/discovery/2026-09-04`, sha: NEW_COMMIT_SHA, force: true }
    ])
  })

  it('surfaces a GitHub failure as a named error rather than a stack', async () => {
    givenGitHubReturns(403)

    await expect(appClient(credentials).openPullRequest(input)).rejects.toThrow(/GitHub refused/)
  })

  it('finds only the open pull requests carrying the label it was asked for', async () => {
    givenOpenPullRequest({ branch: 'source/one', number: 11, labels: ['source', 'submission'] })
    givenOpenPullRequest({ branch: 'discovery/2026-09-04', number: 12, labels: ['source', 'discovery'] })

    const found = await appClient(credentials).findOpenPullRequests('submission')

    expect(found).toEqual([{ number: 11, body: '', branch: 'source/one' }])
  })

  it('updates the open issue with the same title and opens one when there is none', async () => {
    const client = appClient(credentials)
    // The issues endpoint returns pull requests too, and one of them shares the title.
    givenOpenIssue({ number: 5, title: 'Sources failing for 7 days', pullRequest: true })
    givenOpenIssue({ number: 6, title: 'Sources failing for 7 days (last month)' })

    const opened = await client.upsertIssue({
      title: 'Sources failing for 7 days',
      body: 'One row.',
      labels: ['health']
    })

    expect(opened.number).toBe(NEW_ISSUE_NUMBER)
    expect(createdIssues).toEqual([{ title: 'Sources failing for 7 days', body: 'One row.', labels: ['health'] }])

    givenOpenIssue({ number: 33, title: 'Sources failing for 7 days' })
    const updated = await client.upsertIssue({
      title: 'Sources failing for 7 days',
      body: 'Two rows.',
      labels: ['health']
    })

    expect(updated.number).toBe(33)
    expect(createdIssues).toHaveLength(1)
    expect(patchedIssues).toEqual([{ number: 33, body: 'Two rows.', labels: ['health'] }])
  })

  it('closes an issue once its rows have recovered', async () => {
    await appClient(credentials).closeIssue(42)

    expect(patchedIssues).toEqual([{ number: 42, state: 'closed' }])
  })
})
