import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import config from '../../../../oxlint.config.ts'

/**
 * `packages/ui/src/components/` holds two kinds of file: components vendored from the shadcn registry, which
 * follow the registry's shape so `pnpm ui:diff` stays quiet, and components we write, which follow the house
 * style contract. §4 and §5 of `docs/patterns/code-style.md` are lint errors, and the registry breaks both —
 * §4's own text endorses intersecting a primitive's props, which is precisely what `no-inline-object-type`
 * rejects. Rewriting 25 call sites across 13 vendored files would put permanent noise in the drift ledger for a
 * rule the vendored code does not violate in spirit.
 *
 * So the two rules are off for the directory and back on for the files we author. This test is what keeps that
 * second list from silently falling behind: add a hand-written component without listing it here and the suite
 * fails rather than the component quietly escaping the style contract.
 */

const root = join(import.meta.dirname, '../../../..')
const components = join(root, 'packages/ui/src/components')

/** Components authored here rather than installed from the registry. Kept in sync with the override below. */
const HAND_WRITTEN = [
  'autocomplete.tsx',
  'close-mark.tsx',
  'icon.tsx',
  'responsive-alert-dialog.tsx',
  'responsive-dialog.tsx',
  'responsive-popover-content.tsx',
  'responsive-popover.tsx'
]

/** What this reads of the snapshot `pnpm ui:diff` compares with (`scripts/shadcn-baseline.ts`). */
interface Baseline {
  components: string[]
}

const HOUSE_RULES = ['altshelf-style/no-inline-object-type', 'altshelf-style/no-object-destructuring']

const overrideFor = (state: string) =>
  config.overrides?.find(
    (override) =>
      override.files.some((glob) => glob.startsWith('packages/ui/src/components/')) &&
      HOUSE_RULES.every((rule) => override.rules?.[rule] === state)
  )

describe('vendored components', () => {
  it('the directory is exempt from the two rules the registry breaks', () => {
    expect(overrideFor('off')?.files).toEqual(['packages/ui/src/components/*.tsx'])
  })

  it('the hand-written components have the rules back on', () => {
    const files = overrideFor('error')?.files ?? []

    expect(files).toEqual(HAND_WRITTEN.map((name) => `packages/ui/src/components/${name}`))
  })

  it('every hand-written component exists', () => {
    const present = new Set(readdirSync(components))

    expect(HAND_WRITTEN.filter((name) => !present.has(name))).toEqual([])
  })

  it('every other component came from the registry', () => {
    const baseline = JSON.parse(readFileSync(join(root, 'packages/ui/.shadcn-baseline.json'), 'utf8')) as Baseline
    // The registry's too: one whose own version was never installed, and whose divergence is written down all the same.
    const recorded = readdirSync(join(root, 'docs/ui-drift')).map((file) => file.replace(/\.md$/, '.tsx'))
    const known = new Set([...HAND_WRITTEN, ...baseline.components.map((name) => `${name}.tsx`), ...recorded])

    expect(baseline.components.length).toBeGreaterThan(0)
    expect(readdirSync(components).filter((name) => name.endsWith('.tsx') && !known.has(name))).toEqual([])
  })

  it('the drift script skips the same set', () => {
    // `pnpm ui:drift` asks the registry about every component it does not know to be ours, and the CLI errors on a
    // name it has never heard of. Two lists that can disagree is one list too many.
    const script = readFileSync(join(root, 'packages/ui/scripts/ui-drift.ts'), 'utf8')
    const declared = /const HAND_WRITTEN = new Set\(\[(.*?)]\)/s.exec(script)?.[1] ?? ''

    expect([...declared.matchAll(/'([^']+)'/g)].map((match) => `${match[1]}.tsx`)).toEqual(HAND_WRITTEN)
  })
})
