import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * `DESIGN.md`'s body, as fixed by spec §8.5.
 *
 * It is served at `altshelf.app/design.md` and is, with `brand.css` and `AGENTS.md`, what an agent has to work from
 * when it cannot read this repository. A section that goes stale is worse than one that is missing: an agent has no
 * way to tell.
 *
 * The plan asked this to name every component in `src/storefront/` and `src/components/`. The first moved to the
 * app (ADR 0037) and is asserted here. The second is the shadcn Luma set, vendored unmodified — naming
 * thirty-five primitives shadcn already documents would be a second copy to keep current, so the section states
 * their provenance and points at `docs/ui-drift/` for the divergences instead, which is the part that is ours.
 */
const root = join(import.meta.dirname, '../../../..')
const design = readFileSync(join(root, 'DESIGN.md'), 'utf8')

const body = design.slice(design.indexOf('\n# AltShelf'))
const section = (heading: string): string => {
  const start = body.indexOf(`## ${heading}`)
  const next = body.indexOf('\n## ', start + 1)
  return body.slice(start, next === -1 ? undefined : next)
}

const components = readdirSync(join(root, 'apps/web/components/storefront'))
  .filter((file) => file.endsWith('.tsx'))
  .map((file) => file.replace(/\.tsx$/, ''))

const HEADINGS = [
  'Overview',
  'Colors',
  'Typography',
  'Layout',
  'Elevation & Depth',
  'Shapes',
  'Motion',
  'Components',
  'Copy and voice',
  'Composition',
  'Anti-patterns',
  "Do's and Don'ts"
]

describe('the design document', () => {
  for (const heading of HEADINGS) {
    it(`has a ${heading} section`, () => {
      expect(body).toContain(`## ${heading}`)
    })
  }

  it('keeps the twelve sections in the order §8.5 lists them', () => {
    const positions = HEADINGS.map((heading) => body.indexOf(`## ${heading}`))
    expect(positions).toEqual([...positions].toSorted((a, b) => a - b))
  })
})

describe('the Components section', () => {
  const components_ = section('Components')

  it('finds the components it is meant to cover', () => {
    expect(components.length).toBeGreaterThan(0)
  })

  for (const component of components) {
    it(`accounts for ${component}`, () => {
      expect(components_).toContain(`\`${component}\``)
    })
  }

  it('says where the primitives come from rather than restating shadcn', () => {
    expect(components_).toContain('docs/ui-drift')
  })
})

describe('the Anti-patterns section', () => {
  const antiPatterns = section('Anti-patterns')

  it('is a numbered list, so an agent can check itself against it item by item', () => {
    const numbered = antiPatterns.split('\n').filter((line) => /^\d+\. /.test(line))
    expect(numbered.length).toBeGreaterThanOrEqual(10)
  })

  it('names the ones §8.5 requires', () => {
    for (const rule of ['Cards inside cards', 'accent', 'Arbitrary Tailwind', 'Lucide', 'centred dialog', 'sizes']) {
      expect(antiPatterns, rule).toContain(rule)
    }
  })
})
