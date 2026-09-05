import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { stripComments } from './helpers/css'

/**
 * The shape of `packages/ui/src/styles/globals.css`, as fixed by spec §8.3.
 *
 * Two things here are load-bearing in a way that fails quietly rather than loudly, which is why they are pinned:
 * the import order, because `shadcn/tailwind.css` declares the `data-*` custom variants every Base UI component
 * styles itself with; and the scope of the pointer rule, because widening it is a one-word edit that no reviewer
 * would notice and that changes the cursor on every link and every run of text.
 *
 * The plan called this file `pointer-rule.test.ts`. It covers both, so it is named for the file it guards.
 */

const root = join(import.meta.dirname, '../../../..')
const stylesheet = join(root, 'packages/ui/src/styles/globals.css')
const css = readFileSync(stylesheet, 'utf8')

/** Comment text mentions these rules by name, so every count below runs over real declarations. */
const declarations = stripComments(css)

describe('import order', () => {
  it('is tailwindcss, then tw-animate-css, then shadcn/tailwind.css, with nothing between them', () => {
    const imports = [...css.matchAll(/^@import\s+'([^']+)';/gm)].map((match) => match[1] ?? '')

    expect(imports).toEqual(['tailwindcss', 'tw-animate-css', 'shadcn/tailwind.css'])
  })

  it('declares the dark variant after the imports and before the tokens', () => {
    const variant = css.indexOf('@custom-variant dark')
    const lastImport = css.lastIndexOf('@import')
    const root_ = css.indexOf(':root {')

    expect(variant).toBeGreaterThan(lastImport)
    expect(variant).toBeLessThan(root_)
  })

  it('orders the blocks :root, .dark, @theme, @theme inline, @layer base', () => {
    const positions = {
      ':root': css.indexOf(':root {'),
      '.dark': css.indexOf('.dark {'),
      '@theme': css.indexOf('@theme {'),
      '@theme inline': css.indexOf('@theme inline {'),
      '@layer base': css.indexOf('@layer base {')
    }

    for (const [name, position] of Object.entries(positions)) {
      expect(position, `${name} is missing`).toBeGreaterThan(-1)
    }

    expect(Object.values(positions)).toEqual(Object.values(positions).sort((a, b) => a - b))
  })
})

/**
 * Tailwind generates a utility only for a class it finds in a scanned source, and a consumer that imports this file
 * alone — Storybook did, and single-source mode will — scans its own tree and not the package's. Every primitive's
 * class then exists only while some app file happens to use the same one: the primary button lost its foreground
 * the day the news card stopped saying `text-primary-foreground`. The package names its own sources.
 */
describe('the stylesheet declares its own sources', () => {
  it("names the package's components as a Tailwind source", () => {
    expect(css).toMatch(/^@source '\.\.\/components\/\*\*\/\*\.\{ts,tsx\}';$/m)
  })

  it('is loaded by Storybook through the app stylesheet, which names every source the app renders', () => {
    const preview = readFileSync(join(root, 'apps/web/.storybook/preview.tsx'), 'utf8')

    expect(preview).toContain("import '../styles/globals.css'")
    expect(preview).not.toContain("import '@altshelf/ui/styles/globals.css'")
  })
})

describe('the pointer rule', () => {
  it('is scoped to enabled buttons and nothing else', () => {
    expect(css).toContain("button:not(:disabled),\n[role='button']:not(:disabled) {\n  cursor: pointer;\n}")
  })

  it('appears exactly once', () => {
    expect([...declarations.matchAll(/cursor:\s*pointer/g)]).toHaveLength(1)
  })

  it('is not applied to anchors, or to everything', () => {
    // An anchor already shows a pointer in every browser; declaring it again is how `a { cursor: pointer }` creeps
    // in and starts overriding the disabled-button case.
    const offenders = [...declarations.matchAll(/([^{}]+)\{[^{}]*cursor:\s*pointer[^{}]*\}/g)].map((match) =>
      (match[1] ?? '').trim()
    )

    for (const selector of offenders) {
      expect(selector).not.toMatch(/(^|,)\s*\*/)
      expect(selector).not.toMatch(/(^|,)\s*a\b/)
      expect(selector).toContain(':not(:disabled)')
    }
  })
})

describe('the field font-size rule', () => {
  it('applies only to coarse pointers, where iOS would otherwise zoom a field on focus', () => {
    // On a desktop the rule made every field 16px whatever its own size said, and the sidebar's search read a
    // third larger than apps.apple.com's. The zoom it guards against is a touch behaviour.
    expect(declarations).toMatch(
      /@media \(pointer: coarse\) \{\s*input,\s*select,\s*textarea \{\s*font-size: max\(16px, 1rem\);\s*\}\s*\}/
    )
    expect([...declarations.matchAll(/max\(16px, 1rem\)/g)]).toHaveLength(1)
  })
})

describe('what the stylesheet must not contain', () => {
  it('has no light-dark(), which §8.3 replaced with :root and .dark pairs', () => {
    // The Astro sheet used it for nearly every colour. It resolves off `color-scheme` rather than the class
    // next-themes sets, so a single survivor reads the wrong scheme and nothing else on the page does.
    expect(declarations).not.toMatch(/light-dark\(/)
  })

  /**
   * The radius scale is shadcn's, derived from one `--radius` exactly as the Luma preset ships it. An earlier
   * draft declared five bespoke steps traced off the Astro reference, which made `rounded-*` mean something
   * different here from everywhere else shadcn is used, and made the scale a lookup table with one entry per
   * component. This is the guard that it stays derived.
   */
  it('derives every radius from --radius rather than declaring its own', () => {
    const steps = [...declarations.matchAll(/--radius-([\w-]+):\s*([^;]+);/g)]

    expect(steps.length).toBeGreaterThan(0)

    for (const [, name, value] of steps) {
      // A percentage is a ratio of the element rather than a length — the iOS icon mask (ADR 0040) — and has no
      // expression on a pixel scale to derive from.
      if (value?.trim().endsWith('%')) {
        continue
      }
      expect(value, `--radius-${name} is not derived from --radius`).toMatch(/var\(--radius\)/)
    }
  })

  /**
   * The declarations above are only half of §8.3's rule. A component class that writes `border-radius: 9999px`
   * has left the scale just as surely as a token that declares an off-scale value, and it is the harder half to
   * notice: the token block is read in review and a rule three hundred lines down is not.
   *
   * The two allowed shapes are a reference to the scale and a percentage. Percentages are §8.3's "Shapes" row —
   * the squircle icon radius and the round source icon — which are ratios of the element, not lengths, and have
   * no expression on a pixel scale.
   */
  it('uses no border-radius outside the declared scale', () => {
    // Zero is the healthy answer: every radius in the product is a `rounded-*` utility resolving to the scale.
    const uses = [...declarations.matchAll(/(?<!-)border-radius:\s*([^;]+);/g)].map((match) => (match[1] ?? '').trim())

    for (const value of uses) {
      const onScale = value
        .split(/\s+/)
        .every((part) => part.startsWith('var(--radius') || part === '0' || part.endsWith('%') || part === 'inherit')

      expect(onScale, `border-radius: ${value} is not on the measured radius scale`).toBe(true)
    }
  })

  /**
   * Shadows are a scale too, and a shorter one. The Astro sheet grew six one-off `box-shadow` values; each that
   * survives the port is declared as a token here and referenced, so the depth of a sheet and the depth of a card
   * are decided in one place rather than six.
   */
  it('uses no box-shadow that is not a declared token', () => {
    const uses = [...declarations.matchAll(/(?<!-)box-shadow:\s*([^;]+);/g)].map((match) => (match[1] ?? '').trim())

    for (const value of uses) {
      expect(value.startsWith('var(--shadow'), `box-shadow: ${value} is not a declared shadow token`).toBe(true)
    }
  })
})

/**
 * The vocabulary itself, which is the rule the other three serve.
 *
 * shadcn's theme declares thirty-two names and `--radius`. This stylesheet declares those and nothing else. Seven
 * of our own used to live here — a footer surface, a ribbon text colour, a blur material, a per-app tint, a sheet
 * width and two full type scales — and each was a value Tailwind or shadcn already had a name for. The cost of
 * carrying them was not the lines: it was that `rounded-*`, `text-*` and `bg-*` meant something different in this
 * repository from everywhere else the framework is used, so nobody could read a component without reading the
 * stylesheet first. ADR 0036.
 *
 * A new name here is not forbidden — it is a decision, and this test is where it gets made deliberately.
 */
describe("the token vocabulary is shadcn's", () => {
  /** Exactly what `https://ui.shadcn.com/r/colors/zinc.json` declares, less the five chart tokens §8.3 drops. */
  const SHADCN_TOKENS = [
    'accent',
    'accent-foreground',
    'background',
    'border',
    'card',
    'card-foreground',
    'destructive',
    'foreground',
    'input',
    'muted',
    'muted-foreground',
    'popover',
    'popover-foreground',
    'primary',
    'primary-foreground',
    'radius',
    'ring',
    'secondary',
    'secondary-foreground',
    'sidebar',
    'sidebar-accent',
    'sidebar-accent-foreground',
    'sidebar-border',
    'sidebar-foreground',
    'sidebar-primary',
    'sidebar-primary-foreground',
    'sidebar-ring'
  ]

  /**
   * The exception, made deliberately (ADR 0040): a publisher's colour flows through one pair, defaulting to the key
   * colour, set per page by `tintPair` on a hero, a feature card without artwork or a news card. Nothing else of our
   * own is declared, and a third name here is a decision with a record behind it, not an addition.
   */
  const OURS = ['tint', 'tint-foreground']

  it('declares no colour or shape token shadcn does not name, beyond the tint pair', () => {
    const scheme = declarations.slice(declarations.indexOf(':root {'), declarations.indexOf('@theme {'))
    const declared = [...scheme.matchAll(/--([\w-]+):/g)].map((match) => match[1] ?? '')

    expect([...new Set(declared)].toSorted()).toEqual([...SHADCN_TOKENS, ...OURS].toSorted())
  })

  it('adds nothing to the theme but the two font families and the icon mask', () => {
    // `@theme` is Tailwind's own extension point, so a font family belongs here. A size, a spacing step, a
    // shadow, an easing or a breakpoint does not: each of those is a scale the framework already ships. The icon
    // mask is a ratio of the element — iOS's 22.37 % — and has no place on any of those scales (ADR 0040).
    const theme = declarations.slice(declarations.indexOf('@theme {'), declarations.indexOf('@theme inline {'))
    const declared = [...theme.matchAll(/--([\w-]+):/g)].map((match) => match[1] ?? '')

    expect(declared.toSorted()).toEqual(['font-sans', 'font-wordmark', 'radius-icon'])
  })

  it('maps the tint pair onto Tailwind colour utilities', () => {
    const inline = declarations.slice(declarations.indexOf('@theme inline {'), declarations.indexOf('@layer base {'))

    expect(inline).toContain('--color-tint: var(--tint);')
    expect(inline).toContain('--color-tint-foreground: var(--tint-foreground);')
  })

  it('declares no utility of its own, beyond the two the shelf needs', () => {
    // Twenty-one `t-*` utilities used to live here, one per iOS type step. `text-sm` is the same thing with a
    // name every reader already knows, and it scales with Dynamic Type for the same reason. The two that remain
    // are a layout no step can express: a shelf column is the column's width less the gaps, divided by how many
    // whole cards apps.apple.com fits across it (§19.3), and the gap is the spacing step the column subtracts.
    expect([...declarations.matchAll(/@utility ([\w*-]+)/g)].map((match) => match[1])).toEqual([
      'shelf-gap-*',
      'shelf-cols-*'
    ])
  })
})
