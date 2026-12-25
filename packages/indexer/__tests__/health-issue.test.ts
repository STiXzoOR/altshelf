import { beforeEach, describe, expect, it } from 'vitest'
import type { AppClient, FoundIssue, IssueInput } from '../src/github-app.ts'
import type { HealthRow } from '../src/health.ts'
import { HEALTH_ISSUE_TITLE, healthIssueBody, syncHealthIssue } from '../src/health-issue.ts'

const now = new Date('2026-09-04T09:00:00Z')

const row = (over: Partial<HealthRow> & Pick<HealthRow, 'slug'>): HealthRow => ({
  id: `${over.slug}.example/source.json`,
  url: `https://${over.slug}.example/source.json`,
  error: '502 Bad Gateway',
  consecutiveFailures: 12,
  lastFetchedAt: new Date('2026-09-03T09:00:00Z'),
  lastChangedAt: new Date('2026-08-20T09:00:00Z'),
  action: 'wait',
  ...over
})

const rows: HealthRow[] = [
  row({ slug: 'flaky-source' }),
  row({ slug: 'gone-source', error: 'dns: ENOTFOUND gone-source.example', action: 'block', lastChangedAt: null })
]

let openIssue: (FoundIssue & { title: string }) | null
let created: IssueInput[]
let updated: { number: number; body: string }[]
let closed: number[]

const client: AppClient = {
  async installationToken() {
    return 'ghs_test'
  },
  async openPullRequest() {
    throw new Error('not used here')
  },
  async findOpenPullRequests() {
    return []
  },
  async findOpenIssue(title) {
    return openIssue !== null && openIssue.title === title ? { number: openIssue.number, body: openIssue.body } : null
  },
  async upsertIssue(input) {
    if (openIssue !== null && openIssue.title === input.title) {
      updated.push({ number: openIssue.number, body: input.body })
      return { number: openIssue.number }
    }
    created.push(input)
    return { number: 77 }
  },
  async closeIssue(number) {
    closed.push(number)
  }
}

interface GivenIssue {
  title: string
  number: number
  body?: string
}

const givenOpenIssue = (issue: GivenIssue) => {
  openIssue = { title: issue.title, number: issue.number, body: issue.body ?? '' }
}
const bodyListing = (slug: string) => healthIssueBody([row({ slug })], now)

beforeEach(() => {
  openIssue = null
  created = []
  updated = []
  closed = []
})

describe('the health issue', () => {
  it('titles itself exactly as §11.3 does, so it can be found again', async () => {
    await syncHealthIssue(client, rows, now)
    expect(created[0]?.title).toBe('Sources failing for 7 days')
    expect(HEALTH_ISSUE_TITLE).toBe('Sources failing for 7 days')
  })

  it('carries the last error, the last success and a suggested action per source', () => {
    const body = healthIssueBody(rows, now)
    expect(body).toContain('| Source | Last error | Last succeeded | Suggested |')
    expect(body).toContain('502 Bad Gateway')
    expect(body).toContain('2026-08-20')
    expect(body).toMatch(/wait|block|remove/)
    expect(body).toContain('`flaky-source`')
    expect(body).toContain('`gone-source`')
  })

  it('escapes an error message, since it is a stranger’s server talking', () => {
    const body = healthIssueBody([row({ slug: 'odd', error: '| not a cell | ## nor a heading' })], now)
    expect(body).not.toMatch(/^## nor a heading/m)
    expect(body.match(/^\| /gm)).toHaveLength(3)
  })

  it('keeps an error message on its row, and mentions nobody', () => {
    const body = healthIssueBody([row({ slug: 'odd', error: 'bad\r\n\n- [x] checked by @octocat' })], now)
    expect(body).toContain(String.raw`bad \- \[x\] checked by @`)
    expect(body).not.toContain('@octocat')
  })

  it('labels the issue so it can be filtered, and says when it was last updated', async () => {
    await syncHealthIssue(client, rows, now)
    expect(created[0]?.labels).toEqual(['health'])
    expect(created[0]?.body).toContain('2026-09-04')
  })

  it('updates the issue in place rather than opening a second', async () => {
    givenOpenIssue({ title: 'Sources failing for 7 days', number: 5 })
    await syncHealthIssue(client, rows, now)
    expect(created).toHaveLength(0)
    expect(updated.map((issue) => issue.number)).toEqual([5])
  })

  it('drops a recovered source from the issue', async () => {
    givenOpenIssue({ title: 'Sources failing for 7 days', number: 5, body: bodyListing('recovered-source') })
    await syncHealthIssue(client, rows, now)
    expect(updated[0]?.body).not.toContain('recovered-source')
    expect(updated[0]?.body).toContain('flaky-source')
  })

  it('closes the issue when nothing is failing', async () => {
    givenOpenIssue({ title: 'Sources failing for 7 days', number: 5 })
    await syncHealthIssue(client, [], now)
    expect(closed).toEqual([5])
    expect(created).toHaveLength(0)
  })

  it('opens nothing when nothing is failing and no issue is open', async () => {
    await syncHealthIssue(client, [], now)
    expect(created).toHaveLength(0)
    expect(closed).toHaveLength(0)
  })
})
