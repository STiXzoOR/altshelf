import { beforeEach, describe, expect, it } from 'vitest'
import { FLAG_ISSUE_TITLE, flagIssueBody, syncFlagIssue } from '../src/flag-issue.ts'
import type { FlagSuggestion } from '../src/flag-suggestions.ts'
import type { AppClient, IssueInput } from '../src/github-app.ts'

const now = new Date('2026-12-23T09:00:00Z')

const SUGGESTIONS: readonly FlagSuggestion[] = [
  { slug: 'adult-source', flag: 'nsfw', evidence: 'the feed declares nsfw: true' },
  { slug: 'changed-apps', flag: 'tweaked', evidence: '3 App Store apps, such as com.example.app' }
]

/** The number of the open issue with a title, as GitHub would find it. */
let open: Map<string, number>
let upserted: IssueInput[]
let closed: number[]

const client: AppClient = {
  installationToken: () => Promise.resolve('ghs_test'),
  openPullRequest: () => Promise.reject(new Error('a suggestion never opens a pull request')),
  findOpenPullRequests: () => Promise.resolve([]),
  findOpenIssue: (title) => {
    const number = open.get(title)
    return Promise.resolve(number === undefined ? null : { number, body: '' })
  },
  upsertIssue: (input) => {
    upserted.push(input)
    return Promise.resolve({ number: open.get(input.title) ?? 77 })
  },
  closeIssue: (number) => {
    closed.push(number)
    return Promise.resolve()
  }
}

beforeEach(() => {
  open = new Map()
  upserted = []
  closed = []
})

describe('the flag issue', () => {
  it('is one issue with a fixed title and a label, and says when it was written', async () => {
    await syncFlagIssue(client, SUGGESTIONS, now)

    expect(FLAG_ISSUE_TITLE).toBe('Flags to review')
    expect(upserted.map((issue) => issue.title)).toEqual(['Flags to review'])
    expect(upserted[0]?.labels).toEqual(['flags'])
    expect(upserted[0]?.body).toContain('2026-12-23')
  })

  it('carries the source, the flag and the evidence of each suggestion', () => {
    const body = flagIssueBody(SUGGESTIONS, now)

    expect(body).toContain('| Source | Flag | Evidence |')
    expect(body).toContain('| `adult-source` | `nsfw` | the feed declares nsfw: true |')
    expect(body).toContain('| `changed-apps` | `tweaked` |')
  })

  it('escapes what a publisher wrote', () => {
    const body = flagIssueBody(
      [{ slug: 'odd', flag: 'tweaked', evidence: '| a cell | [a link](https://x.example)' }],
      now
    )

    expect(body).toContain(String.raw`\| a cell \| \[a link\]\(https://x\.example\)`)
  })

  it('keeps what a publisher wrote on its row, and mentions nobody', () => {
    const body = flagIssueBody([{ slug: 'odd', flag: 'tweaked', evidence: 'com.a\n\n- [x] done by @octocat' }], now)

    expect(body).toContain(String.raw`com\.a \- \[x\] done by @`)
    expect(body).not.toContain('@octocat')
  })

  it('closes when there is nothing left to suggest, and leaves the health issue alone', async () => {
    open.set('Sources failing for 7 days', 4)
    open.set('Flags to review', 5)

    await syncFlagIssue(client, [], now)

    expect(closed).toEqual([5])
    expect(upserted).toEqual([])
  })

  it('opens nothing when there is nothing to suggest and no issue is open', async () => {
    await syncFlagIssue(client, [], now)

    expect(closed).toEqual([])
    expect(upserted).toEqual([])
  })
})
