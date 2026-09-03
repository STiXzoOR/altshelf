import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const patternsDir = join(root, 'docs/patterns')

const EXPECTED = [
  'code-style.md',
  'components.md',
  'data.md',
  'design-system.md',
  'feeds.md',
  'forms.md',
  'index-files.md',
  'registry.md',
  'storefront-parity.md',
  'testing.md'
]

describe('docs/patterns', () => {
  it('holds exactly the files the spec names', () => {
    expect(readdirSync(patternsDir).toSorted()).toEqual(EXPECTED)
  })

  it('states every rule as a GOOD and BAD pair', () => {
    for (const file of EXPECTED) {
      const body = readFileSync(join(patternsDir, file), 'utf8')
      expect(body, file).toContain('### GOOD')
      expect(body, file).toContain('### BAD')
    }
  })

  // A pattern that cites a path which does not exist is a rule nobody can check against a real example.
  // Subsystems that do not exist yet cite their spec section instead — see docs/patterns/feeds.md.
  it('cites no repository path that does not exist', () => {
    for (const file of EXPECTED) {
      const body = readFileSync(join(patternsDir, file), 'utf8')
      const cited = body.match(/`((?:apps|packages|tooling|lint|docs)\/[\w./-]+)`/g) ?? []
      for (const raw of cited) {
        const path = raw.slice(1, -1)
        expect(existsSync(join(root, path)), `${file} cites ${path}`).toBe(true)
      }
    }
  })

  it('documents the catalog-check suppression', () => {
    const body = readFileSync(join(patternsDir, 'testing.md'), 'utf8')
    expect(body).toContain('knip')
    expect(body).toContain('catalog')
  })
})
