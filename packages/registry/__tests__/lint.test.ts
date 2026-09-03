import { describe, expect, it } from 'vitest'
import { lintRegistry, type LintReport } from '../src/lint.ts'
import type { RegistryEntry } from '../src/schema.ts'

const entry = (slug: string, url: string, over: Partial<RegistryEntry> = {}): RegistryEntry => ({
  slug,
  url,
  trust: 'unverified',
  flags: [],
  origins: ['seed'],
  added: '2026-09-02',
  addedBy: 'seed',
  blocked: false,
  ...over
})

const rules = (report: LintReport) => report.problems.map((problem) => problem.rule)

describe('lintRegistry', () => {
  it('passes a registry with nothing wrong with it', async () => {
    const report = await lintRegistry([entry('utm', 'https://alt.getutm.app')], {})
    expect(report.problems).toEqual([])
    expect(report.ok).toBe(true)
  })

  it('reports two entries with the same slug', async () => {
    const report = await lintRegistry([entry('utm', 'https://a.example'), entry('utm', 'https://b.example')], {})
    expect(rules(report)).toContain('duplicate-slug')
  })

  it('reports two entries with the same URL', async () => {
    const report = await lintRegistry([entry('a', 'https://same.example'), entry('b', 'https://same.example')], {})
    expect(rules(report)).toContain('duplicate-url')
  })

  // The identity is the normalised id, not the raw string. These two rows are one source wearing two URLs, and
  // without this check the seed's mirrors would become two storefronts for the same feed.
  it('reports two URLs that normalise to the same source id', async () => {
    const report = await lintRegistry([entry('a', 'https://example.com/'), entry('b', 'https://example.com')], {})
    expect(rules(report)).toContain('duplicate-id')
  })

  it('names both entries in a duplicate, because a report naming one is half a report', async () => {
    const report = await lintRegistry([entry('a', 'https://example.com/'), entry('b', 'https://example.com')], {})
    const problem = report.problems.find((candidate) => candidate.rule === 'duplicate-id')
    expect(problem?.message).toContain('a')
    expect(problem?.message).toContain('b')
  })

  it('reports a group whose members disagree about trust, since they render as one source', async () => {
    const report = await lintRegistry(
      [
        entry('stix-classic', 'https://a.example', { group: 'stix', trust: 'developer' }),
        entry('stix-pal', 'https://b.example', { group: 'stix', trust: 'unverified' })
      ],
      {}
    )
    expect(rules(report)).toContain('group-disagreement')
  })

  it('touches no network without a fetcher, which is what lets it run in a pre-commit hook', async () => {
    const report = await lintRegistry([entry('utm', 'https://alt.getutm.app')], {})
    expect(report.fetched).toBe(0)
  })

  it('reports a feed that will not fetch, when given a fetcher', async () => {
    const report = await lintRegistry([entry('dead', 'https://dead.example')], {
      fetchFeed: async () => ({ ok: false, message: '404 Not Found' })
    })
    expect(rules(report)).toContain('unfetchable')
    expect(report.fetched).toBe(1)
  })

  it('passes a feed that fetches and parses', async () => {
    const report = await lintRegistry([entry('live', 'https://live.example')], {
      fetchFeed: async () => ({ ok: true })
    })
    expect(report.problems).toEqual([])
  })

  it('writes a summary a reviewer can read without opening the diff', async () => {
    const report = await lintRegistry([entry('a', 'https://example.com/'), entry('b', 'https://example.com')], {})
    expect(report.summary).toContain('example.com')
    expect(report.summary).toContain('1 problem')
  })

  it('says so plainly when there is nothing wrong', async () => {
    const report = await lintRegistry([entry('utm', 'https://alt.getutm.app')], {})
    expect(report.summary).toContain('1 source')
    expect(report.summary).toContain('no problems')
  })
})
