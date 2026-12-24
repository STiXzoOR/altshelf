import { describe, expect, it } from 'vitest'
import { checkSubmission } from '@/modules/submit/check'
import { RELATIONSHIPS } from '@/modules/submit/rules'
import { type SubmitFormValues, submitSchema } from '@/modules/submit/schema'

/**
 * The browser checks a submission by hand, because the schema's library costs more than the form it would check. The
 * schema on the server is the last word, so the two are held to one answer here: the same fields refused, by the same
 * names, and the same values sent on.
 */

const URLS = [
  '',
  ' ',
  'not a url',
  'example.com/source.json',
  'http://example.com/source.json',
  'https://example.com/source.json',
  '  https://example.com/source.json\n',
  'https://exa\tmple.com/a b.json',
  'HTTPS://Example.COM/Source.json?x=1#y',
  'https:example.com',
  'https:/example.com',
  'https://localhost/source.json',
  'https://192.168.0.1/source.json',
  'https://[::1]/source.json',
  'https://user:secret@example.com:8443/',
  'https://bücher.example/',
  'https://under_score.example.com/',
  'https://-bad.example.com/',
  'https://example.com./',
  'https://example.c/',
  `https://${'a'.repeat(64)}.com/`,
  'https://',
  'javascript:alert(1)',
  'ftp://example.com/',
  'xhttps://example.com/'
]

const HANDLES = [
  '',
  ' ',
  'octocat',
  'Octo-Cat-9',
  ' octocat',
  'octocat\n',
  '@octocat',
  '-octocat',
  'octocat-',
  'octo--cat',
  'a'.repeat(39),
  'a'.repeat(40),
  'https://github.com/octocat'
]

const NOTES = [
  '',
  ' ',
  'I publish these.',
  'x'.repeat(500),
  'x'.repeat(501),
  // A code point can be two units long, and the limit is in code points.
  '🎈'.repeat(250),
  '🎈'.repeat(500),
  '🎈'.repeat(501),
  `${'x'.repeat(500)}\uD83C`
]

const RELATIONSHIP_VALUES = [...RELATIONSHIPS, undefined, null, '', 'owner', 'Developer']

/** What the server says of the same values, in the browser's shape: the first message of each field. */
function byTheSchema(values: unknown) {
  const parsed = submitSchema.safeParse(values)
  if (parsed.success) {
    return { values: parsed.data, errors: {} }
  }
  const errors: Record<string, string> = {}
  for (const issue of parsed.error.issues) {
    errors[String(issue.path[0])] ??= issue.message
  }
  return { values: null, errors }
}

const valid = { url: 'https://example.com/source.json', handle: '', relationship: 'found', notes: '' }

const cases = [
  ...URLS.map((url) => ({ ...valid, url })),
  ...HANDLES.map((handle) => ({ ...valid, handle })),
  ...NOTES.map((notes) => ({ ...valid, notes })),
  ...RELATIONSHIP_VALUES.map((relationship) => ({ ...valid, relationship })),
  { url: 'x', handle: '@', relationship: undefined, notes: 'x'.repeat(501) },
  { url: valid.url, relationship: 'found' },
  {}
]

describe('the browser’s check of a submission', () => {
  it.each(cases.map((values) => [JSON.stringify(values).slice(0, 90), values] as const))(
    'answers as the schema does for %s',
    (_name, values) => {
      expect(checkSubmission(values as SubmitFormValues)).toEqual(byTheSchema(values))
    }
  )

  it('has cases on both sides of every rule', () => {
    const refused = new Set(cases.flatMap((values) => Object.keys(byTheSchema(values).errors)))

    expect([...refused].toSorted()).toEqual(['handle', 'notes', 'relationship', 'url'])
    expect(cases.filter((values) => byTheSchema(values).values !== null).length).toBeGreaterThan(15)
  })
})
