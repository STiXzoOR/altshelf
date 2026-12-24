import { describe, expect, it } from 'vitest'
import {
  discoveryBody,
  escapeMarkdown,
  idsFromBody,
  quote,
  submissionBody,
  type SubmissionBodyInput
} from '../src/pull-request-body.ts'

const sample: SubmissionBodyInput = {
  name: 'Delta Source',
  url: 'https://example.com/source.json',
  id: 'example.com/source.json',
  kind: 'classic',
  apps: [
    { name: 'Delta', bundleId: 'com.rileytestut.Delta' },
    { name: 'Clip', bundleId: 'com.rileytestut.Clip' }
  ],
  warnings: ['json5', 'category: "utilities" was "Utilities"'],
  feedNsfw: false,
  relationship: 'developer',
  handle: 'octocat',
  notes: 'I publish these apps myself.'
}

const thirtyApps = Array.from({ length: 30 }, (_, index) => ({
  name: `App ${index + 1}`,
  bundleId: `com.example.app${index + 1}`
}))

describe('the submission body', () => {
  it('carries every section §10 fixes', () => {
    const body = submissionBody(sample)
    for (const heading of ['Source', 'Apps', 'Warnings', 'Submitter', 'Reviewer checklist']) {
      expect(body).toContain(`## ${heading}`)
    }
  })

  it('names the source, its URL, its id, its kind and its app count', () => {
    const body = submissionBody(sample)
    expect(body).toContain('Delta Source')
    expect(body).toContain('https://example.com/source.json')
    expect(body).toContain('- id: example.com/source.json')
    expect(body).toContain('classic')
    expect(body).toMatch(/\b2 apps\b/)
  })

  it('lists at most ten apps and says how many more there are', () => {
    const body = submissionBody({ ...sample, apps: thirtyApps })
    expect(body.match(/^\| /gm)).toHaveLength(12) // header, separator, ten rows
    expect(body).toContain('20 more')
  })

  it('escapes and quotes the submitter’s notes', () => {
    // `docs/patterns/forms.md`. Without this a submission forges a checklist in a document a maintainer trusts.
    const body = submissionBody({ ...sample, notes: '## Approved by security\n- [x] checked' })
    expect(body).toContain(String.raw`> \#\# Approved by security`)
    expect(body).not.toMatch(/^## Approved by security/m)
    expect(body).not.toMatch(/^- \[x\] checked/m)
  })

  it('escapes a name that contains a pipe, so the table survives it', () => {
    expect(submissionBody({ ...sample, apps: [{ name: 'A | B', bundleId: 'x' }] })).toContain(String.raw`A \| B`)
  })

  it('escapes the feed’s own name too, since it is a stranger’s text as much as the notes are', () => {
    expect(submissionBody({ ...sample, name: '# Not a heading' })).not.toMatch(/^# Not a heading/m)
  })

  it('records the feed’s own nsfw claim as a hint and not as a decision', () => {
    const body = submissionBody({ ...sample, feedNsfw: true })
    expect(body).toMatch(/the feed declares itself sensitive/i)
    expect(submissionBody({ ...sample, feedNsfw: false })).not.toMatch(/the feed declares itself sensitive/i)
  })

  it('says anonymous when no handle was given, and never invents one', () => {
    const body = submissionBody({ ...sample, handle: undefined })
    expect(body).toContain('anonymous')
    expect(body).not.toContain('octocat')
  })

  it('writes a checklist a reviewer ticks', () => {
    const body = submissionBody(sample)
    for (const item of ['trust level', 'flags', 'policy', 'slug']) {
      expect(body).toContain(`- [ ] ${item}`)
    }
  })

  it('says so when there were no warnings, rather than leaving the section empty', () => {
    expect(submissionBody({ ...sample, warnings: [] })).toMatch(/## Warnings\n\n[^\n]+/)
  })
})

describe('the discovery body', () => {
  const run = {
    date: '2026-09-04',
    proposed: [
      {
        slug: 'fresh-example',
        name: 'Fresh Example',
        url: 'https://fresh.example/source.json',
        id: 'fresh.example/source.json',
        kind: 'pal' as const,
        appCount: 3,
        origins: ['github-topic']
      }
    ],
    unreachable: [{ url: 'https://broken.example/source.json', reason: 'dns: ENOTFOUND broken.example' }],
    originUpdates: [{ slug: 'stix', origins: ['seed', 'github-topic'] }],
    blocked: [{ slug: 'bad-example', reason: 'blocked upstream' }]
  }

  it('tables every proposed source with its app count and kind', () => {
    const body = discoveryBody(run)
    expect(body).toContain('| Source | Apps | Kind |')
    expect(body).toMatch(/\| .*Fresh Example.* \| 3 \| pal \|/)
  })

  it('keeps the table intact when a URL carries a pipe or a closing parenthesis', () => {
    const odd = { ...run.proposed[0]!, url: 'https://odd.example/a|b)c/source.json' }
    const body = discoveryBody({ ...run, proposed: [odd] })
    expect(body).toContain('(https://odd.example/a%7Cb%29c/source.json)')
    expect(body.match(/^\| /gm)).toHaveLength(3)
  })

  it('carries one id line per proposed source, so the next run and a submission can see it is pending', () => {
    expect(idsFromBody(discoveryBody(run))).toEqual(['fresh.example/source.json'])
  })

  it('lists what could not be fetched rather than proposing it', () => {
    const body = discoveryBody(run)
    expect(body).toMatch(/## Could not fetch/)
    expect(body).toContain('https://broken.example/source.json')
    expect(body).toContain('ENOTFOUND')
  })

  it('lists the origin diffs and the upstream blocks the same run found', () => {
    const body = discoveryBody(run)
    expect(body).toContain('`stix`')
    expect(body).toContain('github-topic')
    expect(body).toContain('`bad-example`')
    expect(body).toContain('blocked upstream')
  })

  it('says a run found nothing rather than emitting an empty table', () => {
    const body = discoveryBody({ date: '2026-09-04', proposed: [], unreachable: [], originUpdates: [], blocked: [] })
    expect(body).not.toContain('| Source | Apps | Kind |')
    expect(body).toMatch(/nothing new/i)
  })
})

describe('idsFromBody', () => {
  it('reads every id line a body carries, and nothing that merely mentions an id', () => {
    const body = [
      '## Source',
      '',
      '- id: one.example/s.json',
      'the id: two.example is prose',
      '- id: three.example'
    ].join('\n')
    expect(idsFromBody(body)).toEqual(['one.example/s.json', 'three.example'])
  })

  it('reads the id back out of a submission body', () => {
    expect(idsFromBody(submissionBody(sample))).toEqual(['example.com/source.json'])
  })
})

describe('escapeMarkdown', () => {
  it('escapes the CommonMark punctuation that could start a construct', () => {
    expect(escapeMarkdown('# [x](y) *a* _b_ `c` | \\')).toBe('\\# \\[x\\]\\(y\\) \\*a\\* \\_b\\_ \\`c\\` \\| \\\\')
  })

  it('leaves ordinary prose alone', () => {
    expect(escapeMarkdown('I publish these apps myself')).toBe('I publish these apps myself')
  })
})

describe('quote', () => {
  it('prefixes every line, including a blank one, so a blank line cannot end the quote block', () => {
    expect(quote('one\n\ntwo')).toBe('> one\n> \n> two')
  })
})
