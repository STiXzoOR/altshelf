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
  'localisation.md',
  'registry.md',
  'storefront-review.md',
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

  // The lint diagnostics send people to a section by number. The numbers came from the monorepo these rules were
  // ported out of, so they are only correct here if this repo's headings are numbered the same way.
  it('numbers every section a lint diagnostic cites by number', () => {
    const plugin = readFileSync(join(root, 'lint/altshelf-style.mjs'), 'utf8')
    const cited = plugin.match(/docs\/patterns\/([\w-]+\.md) §(\d+)/g) ?? []
    expect(cited.length, 'the plugin cites a section somewhere').toBeGreaterThan(0)
    for (const raw of cited) {
      const file = raw.match(/patterns\/([\w-]+\.md)/)?.[1]
      const section = raw.match(/§(\d+)/)?.[1]
      if (file === undefined || section === undefined) {
        throw new Error(`unparsable citation: ${raw}`)
      }
      const body = readFileSync(join(patternsDir, file), 'utf8')
      expect(body, `${raw} points at a section that does not exist`).toMatch(new RegExp(`^## ${section}\\. `, 'm'))
    }
  })

  // Spec §18 lands in milestone 5, but §18.5 says milestone 4's components must already take their strings as
  // props. A pattern nobody wrote down until the milestone that needs it is a pattern retrofitted under deadline.
  it('states the three localisation rules milestone 4 has to build against', () => {
    const body = readFileSync(join(patternsDir, 'localisation.md'), 'utf8')
    expect(body, 'strings reach a component as props').toContain('next-intl')
    expect(body, 'the bare-locale bug').toContain('toLocaleString()')
    expect(body, 'publisher text is not ours to translate').toMatch(/localized/i)
  })
})
