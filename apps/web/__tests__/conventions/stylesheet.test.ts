import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { stripComments, tokenOf, tokensOf } from './helpers/css'

/**
 * The shape of `packages/ui/src/styles/globals.css`, as fixed by spec §8.3.
 *
 * Two things here are load-bearing in a way that fails quietly rather than loudly, which is why they are pinned:
 * the import order, because `shadcn/tailwind.css` declares the `data-*` custom variants every component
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

/** What sits between the braces of the first block that opens with `opener`, nested blocks included. */
function blockAt(opener: string): string {
  const at = declarations.indexOf(`${opener} {`)
  expect(at, `${opener} is missing`).toBeGreaterThan(-1)
  const open = at + opener.length + 1
  let depth = 1
  let cursor = open + 1
  while (cursor < declarations.length && depth > 0) {
    if (declarations[cursor] === '{') {
      depth += 1
    }
    if (declarations[cursor] === '}') {
      depth -= 1
    }
    cursor += 1
  }
  return declarations.slice(open + 1, cursor - 1)
}

const utilityBlock = (name: string): string => blockAt(`@utility ${name}`)

/** One line, single spaces, so an assertion compares what a rule says and not how the formatter wrapped it. */
const flat = (text: string): string => text.replaceAll(/\s+/g, ' ').trim()

describe('import order', () => {
  it('is UI SDK’s layer, then tailwindcss, tw-animate-css and shadcn/tailwind.css, with nothing between them', () => {
    const imports = [...css.matchAll(/^@import\s+'([^']+)';/gm)].map((match) => match[1] ?? '')

    expect(imports).toEqual(['@ui-sdk/core/layer.css', 'tailwindcss', 'tw-animate-css', 'shadcn/tailwind.css'])
  })

  it('reads the selected state as UI SDK writes it, which the registry’s own variant does not', () => {
    expect(declarations.replaceAll(/\s+/g, ' ')).toContain(
      "@custom-variant data-selected { &:where([data-selected]:not([data-selected='false'])) { @slot; } }"
    )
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
 * The three device classes (redesign §4.1). CSS alone chooses the chrome, the dark ground and the type, so exactly one
 * of the three has to match on every screen. `device-class.spec.ts` asks a browser that; this pins the words of it.
 */
describe('the device classes', () => {
  const DEVICE_CLASSES = {
    phone: '(not ((width >= 1000px) and (hover: hover) and (pointer: fine))) and ((width < 740px) or (height < 600px))',
    tablet:
      '(width >= 740px) and (height >= 600px) and (not ((width >= 1000px) and (hover: hover) and (pointer: fine)))',
    desktop: '(width >= 1000px) and (hover: hover) and (pointer: fine)'
  } as const

  for (const [name, query] of Object.entries(DEVICE_CLASSES)) {
    it(`${name} is redesign §4.1's condition, as a custom variant`, () => {
      expect(flat(blockAt(`@custom-variant ${name}`))).toBe(`@media ${query} { @slot; }`)
    })

    it(`${name} is declared after the dark variant and before the tokens`, () => {
      const position = declarations.indexOf(`@custom-variant ${name} {`)

      expect(position).toBeGreaterThan(declarations.indexOf('@custom-variant dark'))
      expect(position).toBeLessThan(declarations.indexOf(':root {'))
    })
  }
})

/**
 * Edge to edge (redesign, amended 2026-12-23): a page's colour and its shelves reach the edges of the screen, and what
 * is read keeps to its measure. `edge-to-edge.spec.ts` measures the two utilities at seven widths.
 */
describe('the room a page has', () => {
  it('is a gutter, the sidebar, a measure, and what a wider screen leaves on each side', () => {
    expect(flat(declarations)).toContain(
      ':root { --gutter: 20px; --dock: 0px; --measure: 1260px; --spare: max(0px, (100vw - var(--dock) - var(--measure)) / 2); }'
    )
  })

  it('widens the gutter to 28 from 740 and 40 from 900', () => {
    expect(flat(declarations)).toContain(
      '@media (width >= 740px) { :root { --gutter: 28px; } } @media (width >= 900px) { :root { --gutter: 40px; } }'
    )
  })

  it('leaves room for the sidebar on a desktop, and gives it a wider measure', () => {
    expect(flat(blockAt('@variant desktop'))).toBe(':root { --dock: 260px; --measure: 1340px; }')
  })

  it('bleeds a shelf to the edge of the screen, at rest in line with the content', () => {
    expect(flat(utilityBlock('bleed'))).toBe(
      '--edge: calc(var(--gutter) + var(--spare)); margin-inline: calc(var(--edge) * -1); padding-inline: var(--edge); scroll-padding-inline: var(--edge);'
    )
  })

  it('floods colour to both edges, under the sidebar too, and keeps what is on it to the measure', () => {
    expect(flat(utilityBlock('flood'))).toBe(
      'margin-inline: calc((var(--dock) + var(--spare)) * -1) calc(var(--spare) * -1); padding-inline: calc(var(--dock) + var(--spare)) var(--spare);'
    )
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
   * The radius scale is the App Store's (ADR 0042, spec §20.3): the seven corners `apps.apple.com` draws — the search
   * field, the sidebar row, a chip, a category tile, a card, a chart card, a search card — declared as literals under Tailwind's
   * names, so `rounded-xl` means its 17px here and a component still reads as Tailwind. The shadcn names above
   * `2xl` are kept so a registry component keeps its shape: `3xl` is the search card's 28 (the search dump,
   * 2026-09-07), and `4xl` is Tailwind's own 32 — Luma's base for the pill, the dialog, the card and the input
   * group; an infinite radius there drew the submit dialog as an ellipse (2026-09-07). The icon mask is the ratio
   * `apps.apple.com` uses.
   */
  it("declares the App Store's radii as literals under Tailwind's names", () => {
    const theme = declarations.slice(declarations.indexOf('@theme {'), declarations.indexOf('@theme inline {'))
    const steps = Object.fromEntries(
      [...theme.matchAll(/--radius-([\w-]+):\s*([^;]+);/g)].map((match) => [match[1], (match[2] ?? '').trim()])
    )

    expect(steps).toEqual({
      xs: '4px',
      sm: '6px',
      md: '9px',
      lg: '12px',
      xl: '17px',
      '2xl': '24px',
      '3xl': '28px',
      '4xl': '32px',
      icon: '23%'
    })
  })

  it('derives no radius from --radius any more', () => {
    expect(declarations).not.toMatch(/calc\(var\(--radius\)/)
  })

  it('paints one page ground per scheme, at every width', () => {
    // §8.3 once gave the desktop a different dark ground from the phone through a `64rem` media block. The App
    // Store's page ground is one value per scheme (§20.2), so the block is gone and nothing may bring it back.
    expect(declarations).not.toContain('64rem')
    expect(declarations).not.toMatch(/@media \(width >= [^)]*\)\s*\{\s*:root\s*\{[^}]*--background:/)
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

    // The one shape that is not a token is the artwork stroke (§20.3): a hairline inside an icon, drawn in the
    // divider colour, which is a line rather than a depth.
    for (const value of uses) {
      expect(
        value.startsWith('var(--shadow') || value === 'inset 0 0 0 0.5px var(--border)',
        `box-shadow: ${value} is not a declared shadow token`
      ).toBe(true)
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
   * colour, set per page by `tintPair` on a hero, a feature card without artwork or a news card. The footer ground
   * is the second (ADR 0042): `apps.apple.com` paints its footer a step off the page, and no shadcn name is that.
   * The ribbon's figures are the third (ADR 0042, measured 2026-09-05): the product page's ribbon sets its values
   * in `--systemGray3` from the opposite scheme, #48484a on the light page and #c7c7cc on the dark — a step stronger
   * than the secondary label, a step quieter than the primary, and no shadcn name is either. A fifth name here is a
   * decision with a record behind it, not an addition.
   */
  const OURS = ['tint', 'tint-foreground', 'footer', 'ribbon-foreground', 'bar', 'chip']

  /**
   * Lengths, not colours: the room every page is laid out in (redesign, amended 2026-12-23). They change with the
   * screen and `calc()` reads them, which a utility class cannot do.
   */
  const ROOM = ['gutter', 'dock', 'measure', 'spare']

  it("declares the phone bar's ground and the chip's, opaque in both schemes, as apps.apple.com measured on 2026-09-07", () => {
    // The bar: white, and rgb(46,46,46) dark. The chip: white, and #363638 dark. Neither is a shadcn name, and the
    // dark card — white at a tenth — is what made the bar see-through and the chips unreadable over the wash.
    const light = tokensOf(css, 'light')
    const dark = tokensOf(css, 'dark')
    expect(tokenOf(light, '--bar')).toBe('oklch(1 0 0)')
    expect(tokenOf(dark, '--bar')).toBe('oklch(0.3012 0 0)')
    expect(tokenOf(light, '--chip')).toBe('oklch(1 0 0)')
    expect(tokenOf(dark, '--chip')).toBe('oklch(0.3336 0.0035 286.21)')
    expect(declarations).toContain('--color-bar: var(--bar);')
    expect(declarations).toContain('--color-chip: var(--chip);')
    // The bar's material: the iOS App Store's saturated 20px blur, by the user's choice.
    expect(declarations).toMatch(/@utility backdrop-material-bar \{\s*backdrop-filter: saturate\(180%\) blur\(20px\);/)
  })

  it("paints the hero card's fill and a fifth of black in its gradient's corner (2026-09-07)", () => {
    // `hero-fill`: the screenshot blurred and saturated to cover the card, at 1.2 so the blur's edges never show.
    expect(declarations).toMatch(
      /@utility hero-fill \{\s*filter: blur\(40px\) saturate\(1\.3\);\s*transform: scale\(1\.2\);/
    )
    // The words' corner: the tint's quarter over black at .65 fading across the card, so white on the black-quarter
    // pill reaches AA on white art.
    const gradient = declarations.slice(
      declarations.indexOf('@utility hero-gradient'),
      declarations.indexOf('@utility hero-fill')
    )
    expect(gradient).toContain('rgb(0 0 0 / 0.65) 0, transparent 100%')
  })

  it('declares no colour or shape token shadcn does not name, beyond ours and the page’s room', () => {
    const scheme = declarations.slice(declarations.indexOf(':root {'), declarations.indexOf('@theme {'))
    const declared = [...scheme.matchAll(/--([\w-]+):/g)].map((match) => match[1] ?? '')

    expect([...new Set(declared)].toSorted()).toEqual([...SHADCN_TOKENS, ...OURS, ...ROOM].toSorted())
  })

  it("adds the App Store's scale to the theme: the fonts, the breakpoints, the radii, the shadows, the mask", () => {
    // `@theme` is Tailwind's own extension point. ADR 0042 puts `apps.apple.com`'s scale there under Tailwind's
    // names — a breakpoint, a radius or a shadow keeps its Tailwind name and takes the App Store's value — and
    // nothing else: a spacing step or an easing is still the framework's own.
    const theme = declarations.slice(declarations.indexOf('@theme {'), declarations.indexOf('@theme inline {'))
    const declared = [...theme.matchAll(/--([\w-]+):/g)].map((match) => match[1] ?? '')

    expect(declared.toSorted()).toEqual(
      [
        'breakpoint-sm',
        'breakpoint-md',
        'breakpoint-lg',
        'breakpoint-xl',
        'breakpoint-2xl',
        'breakpoint-3xl',
        'font-sans',
        'font-wordmark',
        'radius-xs',
        'radius-sm',
        'radius-md',
        'radius-lg',
        'radius-xl',
        'radius-2xl',
        'radius-3xl',
        'radius-4xl',
        'radius-icon',
        'shadow-xs',
        'shadow-sm',
        'shadow-md'
      ].toSorted()
    )
  })

  it('breaks where apps.apple.com breaks', () => {
    const theme = declarations.slice(declarations.indexOf('@theme {'), declarations.indexOf('@theme inline {'))

    for (const [step, width] of [
      ['sm', 484],
      ['md', 740],
      ['lg', 1000],
      ['xl', 1260],
      ['2xl', 1580],
      ['3xl', 1940]
    ] as const) {
      expect(theme).toContain(`--breakpoint-${step}: ${width}px;`)
    }
  })

  it("carries the App Store's two shadows, the same in both schemes", () => {
    const theme = declarations.slice(declarations.indexOf('@theme {'), declarations.indexOf('@theme inline {'))

    expect(theme).toContain('--shadow-sm: 0 3px 9px rgb(0 0 0 / 0.08);')
    expect(theme).toContain('--shadow-md: 0 3px 20px rgb(0 0 0 / 0.08);')
    expect(declarations).not.toContain('dark:shadow-none')
  })

  it('maps the tint pair onto Tailwind colour utilities', () => {
    const inline = declarations.slice(declarations.indexOf('@theme inline {'), declarations.indexOf('@layer base {'))

    expect(inline).toContain('--color-tint: var(--tint);')
    expect(inline).toContain('--color-tint-foreground: var(--tint-foreground);')
  })

  it('declares the utilities §20 names and no other', () => {
    // The shelf utilities are a layout no step can express (§19.3, §20.6): the columns, the rows, the 15px bleed
    // that keeps a card's shadow out of the clip and the mask that fades the strip's edges — and the Today row,
    // two cards with the first stretched beside a 400px one at 534px from `xl` (§20.6). `bleed` and `flood` take a
    // shelf and a colour to the edges of the screen (redesign, amended 2026-12-23). The eleven type roles are the App
    // Store's scale (§20.4), one class per role so a component never names a size. The artwork stroke is the 0.5px
    // inset hairline every App Store icon carries (§20.3). The four materials are the App Store's: the thin one under a
    // glass pill and the dots, the thick one under a shelf paddle, the card's protection layer behind a Today card's
    // words (§20.6), and the hero's wash over an app's artwork (§20.9). The hero gradient is the expanded-media card's
    // masked blur under its words, and the four ambient rules are the wash behind the Apps and grouping pages' top
    // (§20.6).
    expect([...declarations.matchAll(/@utility ([\w*-]+)/g)].map((match) => match[1])).toEqual([
      'shelf-gap-*',
      'shelf-cols-*',
      'shelf-rows-*',
      'shelf-bleed',
      'shelf-mask',
      'bleed',
      'flood',
      'today-row',
      'text-header',
      'text-large-title',
      'text-title-1',
      'text-title-2',
      'text-title-3',
      'text-headline',
      'text-body',
      'text-callout',
      'text-subhead',
      'text-footnote',
      'text-caption',
      'artwork-stroke',
      'backdrop-material',
      'backdrop-material-thick',
      'backdrop-material-bar',
      'backdrop-material-card',
      'backdrop-material-hero',
      'hero-gradient',
      'hero-fill',
      'ambient-layer',
      'ambient-art',
      'ambient-veil',
      'ambient-overlay'
    ])
  })
})

/**
 * The type roles (§20.4). Each is `apps.apple.com`'s size and line height at every width — the website uses one scale
 * at 390 as at 1440 (Task 31) — in rem so Dynamic Type still scales them, and a component names the role rather than
 * either number.
 */
describe('the type roles', () => {
  const ROLES = {
    header: [34, 40],
    'large-title': [26, 32],
    'title-1': [22, 26],
    'title-2': [17, 22],
    'title-3': [15, 20],
    headline: [13, 16],
    body: [13, 16],
    callout: [12, 15],
    subhead: [11, 14],
    footnote: [10, 13],
    caption: [10, 13]
  } as const

  const rem = (px: number): string => `${px / 16}rem`

  for (const [role, sizes] of Object.entries(ROLES)) {
    it(`text-${role} is the App Store's ${sizes.join('/')} at every width`, () => {
      const block = utilityBlock(`text-${role}`)

      expect(block).not.toContain('@media')
      expect(block).toContain(`font-size: ${rem(sizes[0])};`)
      expect(block).toContain(`line-height: ${rem(sizes[1])};`)
    })
  }

  it('sets no weight, which stays font-*', () => {
    for (const role of Object.keys(ROLES)) {
      expect(utilityBlock(`text-${role}`)).not.toContain('font-weight')
    }
  })
})
