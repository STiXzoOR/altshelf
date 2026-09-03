import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const adrDir = join(root, 'docs/adr')

const decisionRows = () => {
  const spec = readFileSync(join(root, 'docs/specs/2026-09-02-altshelf-design.md'), 'utf8')
  const section = spec.slice(spec.indexOf('## 0. Decisions'), spec.indexOf('## 1. Purpose'))
  return section
    .split('\n')
    .filter((line) => line.startsWith('| ') && !line.startsWith('| ---') && !line.includes('| Decision '))
    .map((line) => (line.split('|')[1] ?? '').trim())
}

const records = () => readdirSync(adrDir).filter((f) => /^\d{4}-/.test(f) && f !== '0000-template.md')

describe('architecture decision records', () => {
  it('has one record per decision in spec section 0', () => {
    expect(records()).toHaveLength(decisionRows().length)
  })

  it('numbers them contiguously from 0001', () => {
    const numbers = records()
      .map((f) => Number(f.slice(0, 4)))
      .toSorted((a, b) => a - b)
    expect(numbers).toEqual(numbers.map((_, i) => i + 1))
  })

  it('gives every record the template frontmatter, a spec anchor and the three headings', () => {
    for (const file of records()) {
      const body = readFileSync(join(adrDir, file), 'utf8')
      expect(body, file).toMatch(/^---\n/)
      for (const key of ['title:', 'status:', 'date:', 'decision:', 'spec:']) {
        expect(body, file).toContain(key)
      }
      expect(body, file).toContain('docs/specs/2026-09-02-altshelf-design.md')
      for (const heading of ['## Context', '## Decision', '## Consequences']) {
        expect(body, file).toContain(heading)
      }
    }
  })

  it('defines every term the spec calls domain vocabulary', () => {
    const context = readFileSync(join(root, 'CONTEXT.md'), 'utf8').toLowerCase()
    for (const term of [
      'source',
      'feed',
      'app',
      'listing',
      'version',
      'kind',
      'trust',
      'flag',
      'origin',
      'canonical'
    ]) {
      expect(context).toContain(`## ${term}`)
    }
  })
})
