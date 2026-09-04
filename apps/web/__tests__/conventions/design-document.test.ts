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

/**
 * The four sections milestone 4 left to the design pass, written by milestone 4b from spec §19. A section that still
 * names another milestone as its owner is a section the published document is lying about.
 */
describe('the sections the design pass owed', () => {
  for (const heading of ['Colors', 'Typography', 'Layout', 'Elevation & Depth', 'Shapes', 'Motion']) {
    it(`${heading} no longer defers to a milestone`, () => {
      expect(section(heading)).not.toMatch(/\*\*Milestone \d\*\*|Milestone \d (owns|adds|replaces)/)
    })
  }

  it('names every type role in spec §19.2', () => {
    const typography = section('Typography')
    for (const role of [
      'Large title',
      'Hero title',
      'Hero subtitle',
      'Section title',
      'Feature card title',
      'Row name',
      'Row subtitle',
      'Chart card name',
      'Ribbon label',
      'Ribbon value',
      'Body',
      'Information label',
      'Footnote'
    ]) {
      expect(typography, role).toContain(role)
    }
  })

  it('records the geometry in Tailwind steps', () => {
    const layout = section('Layout')
    for (const step of ['w-64', 'max-w-7xl', 'px-10', 'min-h-72', 'size-48']) {
      // Inside a code span, alone or beside its companions: `size-48 rounded-icon` is still the step.
      expect(layout, step).toMatch(new RegExp(`\`(?:[^\`]*\\s)?${step}(?:\\s[^\`]*)?\``))
    }
  })

  it('names the icon mask token in Shapes', () => {
    expect(section('Shapes')).toContain('`rounded-icon`')
  })

  it('names the publisher colour pair in Colors, with the rule that it is set per page', () => {
    const colors = section('Colors')
    expect(colors).toContain('`--tint`')
    expect(colors).toContain('`--tint-foreground`')
    expect(colors).toContain('tintPair')
  })

  it('carries the real key colour rather than the scaffold neutral', () => {
    // The scaffold's table said `primary` was a neutral grey; the stylesheet has said AltStore teal since ADR 0031.
    expect(section('Colors')).toContain('oklch(0.54 0.08883 198.88)')
    expect(section('Colors')).not.toContain('oklch(0.205 0 0)')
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
