import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { blockIn, stripComments, tokenOf, tokensInMedia, tokensOf } from './helpers/css'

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

const blockAt = (opener: string): string => blockIn(declarations, opener)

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
 * Tailwind 4's own `box-shadow`, layer by layer in its order, as `shadow-*` and `ring-*` write it. Tailwind registers the
 * variables only once a utility that sets them is used, so each has the registered initial value to fall back on.
 */
const COMPOSED = [
  'var(--tw-inset-shadow, 0 0 #0000)',
  'var(--tw-inset-ring-shadow, 0 0 #0000)',
  'var(--tw-ring-offset-shadow, 0 0 #0000)',
  'var(--tw-ring-shadow, 0 0 #0000)',
  'var(--tw-shadow)'
].join(', ')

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
      ':root { --gutter: max(20px, env(safe-area-inset-left), env(safe-area-inset-right)); --dock: 0px; --measure: 1260px; --spare: max(0px, (100vw - var(--dock) - var(--measure)) / 2); }'
    )
  })

  it('widens the gutter to 28 from 740 and 40 from 900, and never lets it be narrower than a side the screen hides', () => {
    // A phone on its side has the camera over one edge. The gutter grows to clear it, so `bleed`, which is made of the
    // gutter, still reaches the edge itself. No browser under test has an inset, so the declaration is what is held.
    const gutter = (width: number): string =>
      `:root { --gutter: max(${width}px, env(safe-area-inset-left), env(safe-area-inset-right)); }`

    expect(flat(declarations)).toContain(
      `@media (width >= 740px) { ${gutter(28)} } @media (width >= 900px) { ${gutter(40)} }`
    )
    expect(declarations.match(/--gutter:/g)).toHaveLength(3)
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

  it('names the brand beside them, whose mark is a component with classes of its own', () => {
    expect(css).toMatch(/^@source '\.\.\/brand\/\*\*\/\*\.\{ts,tsx\}';$/m)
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
      /@media \(pointer: coarse\) \{\s*input,\s*select,\s*textarea \{\s*font-size: max\(16px, calc\(1rem \* var\(--rem-scale\)\)\);\s*\}\s*\}/
    )
    expect([...declarations.matchAll(/max\(16px,/g)]).toHaveLength(1)
  })
})

describe('what the stylesheet must not contain', () => {
  it('has no light-dark(), which §8.3 replaced with :root and .dark pairs', () => {
    // The Astro sheet used it for nearly every colour. It resolves off `color-scheme` rather than the class
    // next-themes sets, so a single survivor reads the wrong scheme and nothing else on the page does.
    expect(declarations).not.toMatch(/light-dark\(/)
  })

  /**
   * The radius scale is the App Store's (ADR 0042, spec §20.3): the six corners `apps.apple.com` draws — the search
   * field, the sidebar row, a chip, a category tile, a card, a chart card — declared as literals under Tailwind's
   * names, so `rounded-xl` means its 17px here and a component still reads as Tailwind. The three above `2xl` are
   * Luma's, named for what they shape (redesign §4.2): `3xl` is a menu and a popover, `4xl` a card and a dialog, and
   * `5xl` the iPhone's sheet, 38 because it floats 8px inside a screen whose own corner is 46. A pill is
   * `rounded-full` and never a step: an infinite radius at `4xl` drew the submit dialog as an ellipse (2026-09-07).
   * The icon mask is the ratio `apps.apple.com` uses.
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
      '5xl': '38px',
      icon: '22.37%'
    })
  })

  it('says what each of the large corners shapes, and never that one of them is the pill', () => {
    const theme = css.slice(css.indexOf('@theme {'), css.indexOf('@theme inline {'))

    expect(theme).not.toContain('is the pill')
    for (const step of ['`3xl`', '`4xl`', '`5xl`']) {
      expect(theme).toContain(step)
    }
  })

  it('draws the icon as a superellipse where the browser has one, and as the plain corner where it has not', () => {
    const block = flat(blockAt('@supports (corner-shape: superellipse(2.32))'))

    expect(block).toContain(':root { --radius-icon: 50%; }')
    expect(block).toContain('.rounded-icon { corner-shape: superellipse(2.32); }')
  })

  it('derives no radius from --radius any more', () => {
    expect(declarations).not.toMatch(/calc\(var\(--radius\)/)
  })

  it('paints one page ground per scheme per chrome', () => {
    // Black under the iPhone and iPad chromes, as in the iOS App Store, and the measured #151515 under the desktop's
    // (redesign §4.2, which replaces §20.2's one ground at every width). The condition is the desktop class negated
    // and never a width, so the ground and the chrome cannot disagree about which device this is.
    const desktop = flat(blockAt('@custom-variant desktop')).replace(/^@media (.+) \{ @slot; \}$/, '$1')
    const notDesktop = `not (${desktop})`

    expect(notDesktop).toBe('not ((width >= 1000px) and (hover: hover) and (pointer: fine))')
    expect(tokensInMedia(css, notDesktop, 'dark')).toEqual({
      '--background': 'oklch(0 0 0)',
      '--card': 'oklch(0.2393 0 0)'
    })
    expect(tokensInMedia(css, notDesktop, 'light')).toEqual({})
    expect(tokenOf(tokensOf(css, 'dark'), '--background')).toBe('oklch(0.1957 0 0)')

    // `:root`, `.dark` and that one block. A fourth would be a ground some screen paints and nothing here knows of.
    expect([...declarations.matchAll(/--background:/g)]).toHaveLength(3)

    // §20.2's ground changed at 64rem. A length of 64rem is an ordinary size (`--max-width-5xl` is one); a condition on
    // it would be a ground that follows the width again.
    const conditions = [...declarations.matchAll(/@media([^{]+)\{/g)].map((match) => flat(match[1] ?? ''))
    expect(conditions).toContain(notDesktop.replace(/^not (.+)$/, '(not $1)'))
    expect(conditions.filter((condition) => condition.includes('64rem'))).toEqual([])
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
    const uses = [...declarations.matchAll(/(?<!-)box-shadow:\s*([^;]+);/g)].map((match) => flat(match[1] ?? ''))

    // Two shapes are not tokens. The artwork stroke (§20.3) is a hairline inside an icon, drawn in the divider
    // colour: a line rather than a depth. A material's depth (redesign §4.2) is declared once, inside its utility, as
    // locals that change with the scheme, so a `--shadow-*` token would be a second place to decide it; it paints
    // through Tailwind's own list, and the test below says what it may put there.
    const ALLOWED = ['inset 0 0 0 0.5px var(--border)', COMPOSED]
    for (const value of uses) {
      expect(
        value.startsWith('var(--shadow') || ALLOWED.includes(value),
        `box-shadow: ${value} is not a declared shadow token`
      ).toBe(true)
    }
  })

  it('writes Tailwind’s shadow list in the materials alone, and only a material’s own depth into it', () => {
    const depths = [...declarations.matchAll(/--tw-[\w-]+:\s*[^;]+;/g)].map((match) => flat(match[0]))

    expect(depths.toSorted()).toEqual([
      '--tw-shadow: var(--material-rim), var(--material-shadow);',
      '--tw-shadow: var(--material-rim), var(--material-shadow);',
      '--tw-shadow: var(--material-rim), var(--material-shadow);',
      '--tw-shadow: var(--material-shadow);'
    ])
    expect(flat(declarations).split(`box-shadow: ${COMPOSED};`)).toHaveLength(5)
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
   * than the secondary label, a step quieter than the primary, and no shadcn name is either. The warning pair is the
   * fourth (ADR 0036, amended 2026-12-24): shadcn names what destroys and nothing that only warns. The scrim is the fifth,
   * amended there the same day: shadcn types it out in each overlay. A sixth name here is a decision with a record behind
   * it, not an addition.
   */
  const OURS = ['tint', 'tint-foreground', 'footer', 'ribbon-foreground', 'scrim', 'warning', 'warning-tint']

  /**
   * Lengths, not colours: the room every page is laid out in (redesign, amended 2026-12-23). They change with the
   * screen and `calc()` reads them, which a utility class cannot do.
   */
  const ROOM = ['gutter', 'dock', 'measure', 'spare']

  /** Where a phone's product bar stands and how high it is, which the offline banner under it needs too. */
  const PRODUCT_BAR = ['product-bar-top', 'product-bar-height'] as const

  /** A number: what a rem is multiplied by, so a root of 17px paints what a root of 16 does. */
  const SCALE = ['rem-scale']

  it('has no ground for an opaque phone bar or an opaque chip, which went with the menu bar and the old chips', () => {
    expect(declarations).not.toMatch(/--(color-)?(bar|chip)\b/)
  })

  it("paints a card's wash as its own picture blurred, and dark enough for white words whatever the picture", () => {
    // At 1.2 so the blur's edges never show. `token-contrast.test.ts` works out what is left for the words.
    expect(flat(utilityBlock('hero-fill'))).toBe(
      'filter: blur(40px) saturate(3) brightness(0.6); transform: scale(1.2); will-change: transform; opacity: 0.6;'
    )
  })

  it('lights a publisher’s colour with the picture, the same on a card and behind a page', () => {
    // Dodged, a colour keeps the channels it has: white makes it brighter and not paler, and black leaves it alone.
    // Nothing saturates it: that clips, and turns the hue.
    const light = 'contrast(0.6) brightness(0.38); mix-blend-mode: color-dodge; opacity: 0.9;'

    expect(flat(utilityBlock('hero-glow'))).toBe(
      `filter: blur(40px) ${light} transform: scale(1.2); will-change: transform;`
    )
    expect(flat(utilityBlock('ambient-glow'))).toBe(`filter: blur(100px) ${light} transform: scale(1.4);`)
  })

  it('declares no colour or shape token shadcn does not name, beyond ours, the page’s room, the product bar’s and the rem’s scale', () => {
    const scheme = declarations.slice(declarations.indexOf(':root {'), declarations.indexOf('@theme {'))
    const declared = [...scheme.matchAll(/--([\w-]+):/g)].map((match) => match[1] ?? '')

    expect([...new Set(declared)].toSorted()).toEqual(
      [...SHADCN_TOKENS, ...OURS, ...ROOM, ...PRODUCT_BAR, ...SCALE].toSorted()
    )
  })

  it("adds the App Store's scale to the theme: the fonts, the breakpoints, the radii, the shadows, the mask", () => {
    // `@theme` is Tailwind's own extension point. ADR 0042 puts `apps.apple.com`'s scale there under Tailwind's
    // names — a breakpoint, a radius or a shadow keeps its Tailwind name and takes the App Store's value. The spacing
    // unit, the core text steps and the maximum widths keep the framework's values too, times the rem's scale. An
    // easing is still the framework's own.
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
        'radius-5xl',
        'radius-icon',
        'shadow-xs',
        'shadow-sm',
        'shadow-md',
        'spacing',
        ...['xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl', '9xl'].map(
          (step) => `text-${step}`
        ),
        ...['3xs', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl'].map(
          (step) => `max-width-${step}`
        )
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
    // The shelf utilities are a layout no step can express (§19.3, §20.6): the columns, the rows — and the Today
    // row, two cards with the first stretched beside a 400px one at 400px from `xl` (§20.6). `bleed` and `flood` take a
    // shelf and a colour to the edges of the screen (redesign, amended 2026-12-23). The eleven type roles are iOS's
    // sizes, and the desktop's under `desktop` (redesign §4.2), one class per role so a component never names a size.
    // The artwork stroke is the 0.5px inset hairline every App Store icon carries (§20.3). The six materials are the glass control layer
    // (redesign §4.2). `hero-fill` and `hero-glow` are a card's own wash, without its publisher's colour and with it, and the four
    // ambient rules are the wash behind the Apps and category pages' top (redesign §4.3). `page-edge` is the colour the
    // body has while a page is at its top, and `hero-edge` where a header starts from it. `product-bar` is the bar that
    // arrives as a phone's header leaves, `product-corner` where that header's round buttons stand, and `toast-corner` where a toast
    // does.
    expect([...declarations.matchAll(/@utility ([\w*-]+)/g)].map((match) => match[1])).toEqual([
      'shelf-gap-*',
      'shelf-cols-*',
      'shelf-rows-*',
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
      'material-glass',
      'material-glass-thick',
      'material-bar',
      'material-clear',
      'material-tinted',
      'material-thumb',
      'hero-fill',
      'hero-glow',
      'ambient-layer',
      'ambient-art',
      'ambient-glow',
      'ambient-veil',
      'page-edge',
      'hero-edge',
      'product-bar',
      'product-corner',
      'toast-corner'
    ])
  })
})

/**
 * Glass is the floating control layer and content stays solid (redesign §4.2, amended 2026-12-23). A material keeps
 * its light and dark values inside its own utility, so `:root` gains no name for them, and every one that blurs has a
 * solid form for a reader or a browser that will not have the blur.
 */
describe('the materials (redesign §4.2, Appendix A)', () => {
  const darkOf = (name: string): string => flat(blockIn(utilityBlock(name), '&:is(.dark *)'))
  /** The utility without its nested blocks: what a light page paints. */
  const lightOf = (name: string): string => {
    const block = utilityBlock(name)
    return flat(block.slice(0, block.indexOf('&:is(.dark *)')))
  }

  const REDUCED = '@media (prefers-reduced-transparency: reduce)'
  const UNSUPPORTED = '@supports not (backdrop-filter: blur(1px))'
  const CONTRAST = '@media (prefers-contrast: more)'

  it('glass is a translucent white under a rim, an edge and a soft shadow, over a 22px blur', () => {
    const light = lightOf('material-glass')

    for (const declaration of [
      '--material-fill: linear-gradient(180deg, oklch(1 0 0 / 0.8), oklch(1 0 0 / 0.6));',
      '--material-solid: oklch(0.99 0.001 286);',
      '--material-rim: inset 0 1px 0 oklch(1 0 0 / 0.95), inset 0 -0.5px 0 oklch(1 0 0 / 0.4), inset 0 0 0 0.5px oklch(1 0 0 / 0.55);',
      '--material-edge: oklch(0 0 0 / 0.07);',
      '--material-shadow: 0 var(--material-drop, 10px 30px) oklch(0 0 0 / 0.1), 0 1px 3px oklch(0 0 0 / 0.06);',
      'background: var(--material-fill);',
      'backdrop-filter: blur(22px) saturate(180%);',
      'border: 0.5px solid var(--material-edge);',
      '--tw-shadow: var(--material-rim), var(--material-shadow);',
      `box-shadow: ${COMPOSED};`
    ]) {
      expect(light).toContain(declaration)
    }
  })

  it('glass is a translucent grey in dark, with the same blur', () => {
    expect(darkOf('material-glass')).toBe(
      [
        '--material-fill: linear-gradient(180deg, oklch(0.34 0 0 / 0.72), oklch(0.22 0 0 / 0.66));',
        '--material-solid: oklch(0.27 0 0);',
        '--material-rim: inset 0 1px 0 oklch(1 0 0 / 0.22), inset 0 -0.5px 0 oklch(1 0 0 / 0.06), inset 0 0 0 0.5px oklch(1 0 0 / 0.14);',
        '--material-edge: oklch(1 0 0 / 0.08);',
        '--material-shadow: 0 var(--material-drop, 10px 30px) oklch(0 0 0 / 0.5), 0 1px 3px oklch(0 0 0 / 0.4);'
      ].join(' ')
    )
  })

  it("a bar's glass is the same glass with a fill its words read on, whatever scrolls behind it", () => {
    expect(lightOf('material-bar')).toBe(
      '@apply material-glass; --material-fill: linear-gradient(180deg, oklch(1 0 0 / 0.8), oklch(1 0 0 / 0.78));'
    )
    expect(darkOf('material-bar')).toBe(
      '--material-fill: linear-gradient(180deg, oklch(0.304 0 0 / 0.86), oklch(0.193 0 0 / 0.86));'
    )
  })

  it('thick glass is the same glass with a fill what is behind it can only tint', () => {
    expect(lightOf('material-glass-thick')).toBe(
      '@apply material-glass; --material-fill: linear-gradient(180deg, oklch(0.985 0.002 286 / 0.9), oklch(0.965 0.003 286 / 0.86));'
    )
    expect(darkOf('material-glass-thick')).toBe(
      '--material-fill: linear-gradient(180deg, oklch(0.27 0 0 / 0.86), oklch(0.21 0 0 / 0.86));'
    )
  })

  it('clear glass is thin and white over a third of black, under white words, and the same in both schemes', () => {
    const block = flat(utilityBlock('material-clear'))

    for (const declaration of [
      '--material-fill: linear-gradient(180deg, oklch(1 0 0 / 0.28), oklch(1 0 0 / 0.12));',
      '--material-shade: oklch(0 0 0 / 0.35);',
      '--material-solid: oklch(0.42 0 0);',
      '--material-rim: inset 0 1px 0 oklch(1 0 0 / 0.45);',
      '--material-edge: oklch(1 0 0 / 0.25);',
      '--material-shadow: 0 6px 18px oklch(0 0 0 / 0.18);',
      'background: var(--material-fill), var(--material-shade);',
      'backdrop-filter: blur(14px) saturate(170%);',
      'border: 0.5px solid var(--material-edge);',
      '--tw-shadow: var(--material-rim), var(--material-shadow);',
      `box-shadow: ${COMPOSED};`,
      'color: oklch(1 0 0);'
    ]) {
      expect(block).toContain(declaration)
    }
    expect(block).not.toContain('.dark')
  })

  it('tinted glass is the key colour with a rim and a glow, and blurs nothing', () => {
    const light = lightOf('material-tinted')

    for (const declaration of [
      '--material-fill: linear-gradient(180deg, oklch(0.55 0.09 196), oklch(0.46 0.088 200));',
      '--material-rim: inset 0 1px 0 oklch(1 0 0 / 0.4), inset 0 0 0 0.5px oklch(1 0 0 / 0.25);',
      '--material-shadow: 0 6px 16px oklch(0.5 0.09 199 / 0.3);',
      'background: var(--material-fill);',
      'border: 0;',
      '--tw-shadow: var(--material-rim), var(--material-shadow);',
      `box-shadow: ${COMPOSED};`,
      'color: var(--primary-foreground);'
    ]) {
      expect(light).toContain(declaration)
    }
    expect(darkOf('material-tinted')).toBe(
      [
        '--material-fill: linear-gradient(180deg, oklch(0.8 0.08 172), oklch(0.7 0.08 175));',
        '--material-rim: inset 0 1px 0 oklch(1 0 0 / 0.5), inset 0 0 0 0.5px oklch(1 0 0 / 0.25);',
        '--material-shadow: 0 6px 16px oklch(0.72 0.08 173 / 0.24);'
      ].join(' ')
    )
    expect(utilityBlock('material-tinted')).not.toContain('backdrop-filter')
  })

  it('the thumb is a solid light grey, or a solid mid grey in dark, a step above its track', () => {
    expect(lightOf('material-thumb')).toBe(
      [
        '--material-fill: linear-gradient(180deg, oklch(1 0 0), oklch(0.97 0 0));',
        '--material-shadow: 0 2px 8px oklch(0 0 0 / 0.12), inset 0 1px 0 oklch(1 0 0 / 0.2);',
        'background: var(--material-fill);',
        '--tw-shadow: var(--material-shadow);',
        `box-shadow: ${COMPOSED};`
      ].join(' ')
    )
    expect(darkOf('material-thumb')).toBe('--material-fill: linear-gradient(180deg, oklch(0.52 0 0), oklch(0.42 0 0));')
  })

  for (const name of ['material-glass', 'material-clear']) {
    it(`${name} is solid with Reduce Transparency on, and where the browser has no backdrop filter`, () => {
      for (const condition of [REDUCED, UNSUPPORTED]) {
        expect(flat(blockIn(utilityBlock(name), condition)), condition).toBe(
          'background: var(--material-solid); backdrop-filter: none;'
        )
      }
    })

    it(`${name} is solid with a full line in the words' own colour under Increased Contrast`, () => {
      expect(flat(blockIn(utilityBlock(name), CONTRAST))).toBe(
        'background: var(--material-solid); backdrop-filter: none; border: 1px solid currentColor;'
      )
    })
  }

  for (const name of [
    'material-glass',
    'material-glass-thick',
    'material-bar',
    'material-clear',
    'material-tinted',
    'material-thumb'
  ]) {
    it(`${name} composes with a ring, so a control made of it still shows its focus`, () => {
      // A ring utility sets `--tw-ring-shadow` and writes this same list. Whichever of the two sorts last, both paint.
      // Thick glass and a bar's are the thin one with another fill, and take their depth from it.
      const REFILLED = ['material-glass-thick', 'material-bar']
      const block = flat(utilityBlock(REFILLED.includes(name) ? 'material-glass' : name))

      expect(block).toMatch(/--tw-shadow: (var\(--material-rim\), )?var\(--material-shadow\);/)
      expect(block.match(/box-shadow: [^;]+;/g)).toEqual([`box-shadow: ${COMPOSED};`])
      for (const refilled of REFILLED) {
        expect(flat(utilityBlock(refilled)), refilled).toMatch(/^@apply material-glass;(?!.*box-shadow)/)
      }
    })
  }

  it('leaves the prefix to Lightning CSS, which writes one set where it finds a pair', () => {
    expect(declarations).not.toContain('-webkit-backdrop-filter')
  })

  it('has no frost that is not glass', () => {
    const outside = declarations.replaceAll(/@utility material-[\w-]+ \{[\s\S]*?\n\}/g, '')

    expect(outside).not.toMatch(/backdrop-(filter|blur)/)
  })
})

/** The page wash, recipe A (redesign §4.3), as numbers a component cannot show. */
describe('the page wash', () => {
  it('lays a very soft picture over the card’s colour, and shows one layer at a time without fading it', () => {
    const art = flat(utilityBlock('ambient-art'))

    // Wide enough that no shape of an icon is left, and faint enough that its white is a tint of the colour under it.
    expect(art).toContain('filter: blur(100px) saturate(2);')
    expect(art).toContain('transform: scale(1.4);')
    expect(art).toContain('opacity: 0.2;')
    expect(flat(utilityBlock('ambient-layer'))).toContain('visibility: hidden;')
    // A blurred layer is never animated by its opacity, and is blended with nothing.
    for (const name of ['ambient-layer', 'ambient-art', 'ambient-veil']) {
      expect(utilityBlock(name), name).not.toMatch(/transition|animation|mix-blend/)
    }
  })

  it('veils it at 62 % light and 45 % dark, and has gone into the page by 80 % of its height', () => {
    const veil = flat(utilityBlock('ambient-veil'))

    expect(veil).toContain('--ambient-veil: oklch(0.97 0.002 286 / 0.62);')
    expect(veil).toContain('--ambient-veil: oklch(0 0 0 / 0.45);')
    expect(veil).toContain('linear-gradient(180deg, transparent 30%, var(--background) 80%)')
  })
})

/** What Safari paints above a page is one colour, and an icon may be any. */
describe('a header’s edge', () => {
  it('is there only where Safari paints above the page, so every other browser has the header as it was', () => {
    expect(flat(utilityBlock('hero-edge'))).toBe(
      'display: none; @supports (animation-timeline: scroll()) and (-webkit-touch-callout: none) { @variant phone { display: block; } @variant tablet { display: block; } }'
    )
  })
})

/** The phone's product bar (the plan's amendment 25): no script runs for it. */
describe('the product bar', () => {
  const bar = flat(utilityBlock('product-bar'))
  const frames = flat(blockAt('@keyframes product-bar'))

  it('fades in where it stands as the page scrolls, and takes no press and no focus until then', () => {
    expect(bar).toContain('animation-timeline: scroll(root);')
    expect(bar).toContain('animation-range: 250px 330px;')
    expect(frames).toBe(
      'from { visibility: hidden; opacity: 0; } 1% { visibility: visible; } to { visibility: visible; opacity: 1; }'
    )
  })

  it('is simply there where the browser cannot tie it to the scroll, with the corner buttons under it', () => {
    // Everything that hides it is inside the condition.
    expect(bar).toMatch(/@supports \(animation-timeline: scroll\(\)\) \{ animation:/)
    expect(bar.slice(0, bar.indexOf('@supports'))).not.toMatch(/visibility|opacity|animation/)
    expect(flat(utilityBlock('product-corner'))).toContain('@supports not (animation-timeline: scroll())')
  })

  it('has a height that grows with the reader’s text, in one place for itself and for the banner under it', () => {
    expect(flat(declarations)).toContain('--product-bar-height: calc(var(--spacing) * 13);')
    expect(bar).toContain('top: var(--product-bar-top); height: var(--product-bar-height);')
  })
})

/** A toast and the product bar both stand at a phone's top, and the bar has the way back and Get on it. */
describe('the toasts', () => {
  const corner = flat(utilityBlock('toast-corner'))
  const under = 'top: calc(var(--product-bar-top) + var(--product-bar-height) + var(--spacing) * 2);'

  it('go under the product bar as it arrives, on the same scroll, and stand at the top until then', () => {
    expect(corner).toContain('animation-timeline: scroll(root);')
    expect(corner).toContain('animation-range: 250px 330px;')
    expect(flat(blockAt('@keyframes toast-corner'))).toContain(`to { ${under}`)
  })

  it('stand under it always where the bar never leaves', () => {
    expect(corner).toContain(`@supports not (animation-timeline: scroll()) { ${under} }`)
  })

  it('do so on a phone, and only where the page has the bar', () => {
    expect(corner).toContain("@variant phone { :root:has([data-slot='product-bar']) & {")
  })
})

/**
 * An iPhone's own text size (the plan's amendment 37). `-apple-system-body` makes the root 17px at the default
 * setting, so a plain rem paints 6 % larger there than the approved design, which was drawn on a root of 16. A browser
 * under test skips the block that says so, so what a rem comes to is worked out here instead.
 */
/**
 * One page to the next (redesign §4.4, amended 2026-12-23). React starts the transition once the new page is there and
 * the browser draws it, so what is here is all the motion there is.
 */
describe('the way from one page to the next', () => {
  /** iOS and iPadOS: the desktop class negated, as the dark page's ground is. */
  const touch = () => {
    const opener = '@media (not ((width >= 1000px) and (hover: hover) and (pointer: fine)))'
    const after = declarations.slice(declarations.indexOf('@keyframes page-push'))
    return flat(blockIn(after, opener))
  }
  const still = () => {
    const after = declarations.slice(declarations.indexOf('@keyframes page-push'))
    return flat(blockIn(after, '@media (prefers-reduced-motion: reduce)'))
  }

  it('pushed pages slide on phone and tablet, and are there at once with reduced motion', () => {
    // 28px over 380 ms on iOS's curve, never fading, from the other side on the way back.
    expect(touch()).toContain(
      ':root:active-view-transition-type(push)::view-transition-new(.page), :root:active-view-transition-type(push)::view-transition-new(.app-icon):only-child { animation: page-push 380ms cubic-bezier(0.32, 0.72, 0, 1) backwards; }'
    )
    expect(touch()).toContain(
      ':root:active-view-transition-type(back)::view-transition-new(.page), :root:active-view-transition-type(back)::view-transition-new(.app-icon):only-child { animation: page-back 380ms cubic-bezier(0.32, 0.72, 0, 1) backwards; }'
    )
    expect(flat(blockAt('@keyframes page-push'))).toBe('from { translate: 28px; }')
    expect(flat(blockAt('@keyframes page-back'))).toBe('from { translate: -28px; }')
    expect(still()).toBe(
      '::view-transition-group(*), ::view-transition-new(*) { animation: none !important; } ::view-transition-old(*) { display: none; }'
    )
  })

  it('slides it over the page it came from, as iOS does, which stands still under it', () => {
    expect(touch()).toContain('::view-transition-old(.page) { display: block; animation: none; }')
  })

  it('shows any other page at once there, and what leaves is gone', () => {
    expect(touch()).toContain('::view-transition-old(*) { display: none; }')
    expect(touch()).toContain('::view-transition-new(*) { animation: none; }')
  })

  it('cross-fades on a desktop, and briefly', () => {
    expect(flat(declarations)).toContain(
      '::view-transition-old(*), ::view-transition-new(*) { animation-duration: 210ms; }'
    )
  })

  it('leaves the bars where they are, in the shape their frost is cut to', () => {
    expect(flat(declarations)).toContain(
      '::view-transition-group(.bar) { @apply rounded-full; z-index: 1; animation: none; }'
    )
    // Over the page: a new page's picture is laid on top of everything the old one had, the bars among it.
    expect(flat(declarations)).toContain('::view-transition-group(tab-selection) { z-index: 2; }')
    expect(flat(declarations)).toContain('::view-transition-group(sidebar) { @apply rounded-3xl; }')
  })

  it('names the bars only while a page moves, because one drawn apart from a page that is there frosts nothing', () => {
    expect(flat(declarations)).toContain(
      '@custom-variant pushed { &:where(:root:active-view-transition-type(push, back) *) { @slot; } }'
    )
  })

  it('does not animate over an open sheet, which the bars would be drawn above', () => {
    expect(flat(declarations)).toContain(
      ":root:has([data-slot$='-overlay'])::view-transition-group(*), :root:has([data-slot$='-overlay'])::view-transition-new(*) { animation: none !important; }"
    )
  })
})

describe("the root's scale", () => {
  const dynamicType = flat(blockAt('@supports (font: -apple-system-body) and (-webkit-touch-callout: none)'))

  it('is one, and sixteen seventeenths where the root is the reader’s own text size', () => {
    // On `:root` in both places: on `html` the second would be the less specific of the two and never apply.
    expect(flat(declarations)).toContain(':root { --rem-scale: 1; }')
    expect(dynamicType).toBe(':root { --rem-scale: calc(16 / 17); font: -apple-system-body; }')
    expect(declarations.indexOf('--rem-scale: 1;')).toBeLessThan(declarations.indexOf('--rem-scale: calc('))
  })

  it('brings a page title to 34px on an iPhone at the default text size, and lets it grow from there', () => {
    const [size] = /[\d.]+(?=rem)/.exec(utilityBlock('text-large-title')) ?? []
    const [, over, under] = /--rem-scale: calc\((\d+) \/ (\d+)\)/.exec(dynamicType) ?? []
    const paintedAt = (root: number): number => (root * Number(size) * Number(over)) / Number(under)

    expect(paintedAt(17)).toBeCloseTo(34, 5)
    // iOS's largest ordinary setting makes body text 23px.
    expect(paintedAt(23)).toBeCloseTo(46, 5)
  })

  it('is on every rem in the stylesheet', () => {
    const rems = [...declarations.matchAll(/[\d.]+rem\b[^;,)]*/g)].map((match) => match[0])

    expect(rems.length).toBeGreaterThan(40)
    expect(rems.filter((use) => !/^[\d.]+rem \* var\(--rem-scale$/.test(use))).toEqual([])
  })

  it('reaches text that no role sizes, which inherits the root’s own size', () => {
    expect(flat(declarations)).toContain(
      'body { font-family: var(--font-sans); font-size: calc(1rem * var(--rem-scale));'
    )
  })

  it('is on every length a primitive writes, which takes the spacing unit rather than a rem', () => {
    const source = join(root, 'packages/ui/src')
    const files = readdirSync(source, { recursive: true, encoding: 'utf8' }).filter((file) => /\.tsx?$/.test(file))
    const offenders = files.flatMap((file) =>
      [...stripComments(readFileSync(join(source, file), 'utf8')).matchAll(/[\d.]+rem\b/g)].map(
        (match) => `${file}: ${match[0]}`
      )
    )

    expect(files.length).toBeGreaterThan(20)
    expect(offenders).toEqual([])
  })
})

/**
 * The type roles (redesign §4.2): iOS's sizes under the iPhone and iPad chromes, the desktop's own under `desktop`. All
 * are in rem, so Dynamic Type still scales them, and a component names the role rather than any of the four numbers.
 *
 * Four desktop pairs are the approved design's (2026-12-23) and not §20.4's: `large-title` was 26/32, `title-2` 17/22,
 * `body` 13/16 and `callout` 12/15. The rest of the desktop's are §20.4's.
 */
describe('the type roles', () => {
  const ROLES = {
    header: { base: [28, 32], desktop: [34, 40], spacing: '-0.014em' },
    'large-title': { base: [34, 41], desktop: [28, 34], spacing: '-0.014em' },
    'title-1': { base: [20, 25], desktop: [22, 26] },
    'title-2': { base: [22, 28], desktop: [20, 26], spacing: '-0.008em' },
    'title-3': { base: [16, 21], desktop: [15, 20] },
    headline: { base: [15, 20], desktop: [13, 16] },
    body: { base: [15, 20], desktop: [15, 22] },
    callout: { base: [13, 17], desktop: [13, 17] },
    subhead: { base: [11, 13], desktop: [11, 14] },
    footnote: { base: [10, 12], desktop: [10, 13] },
    caption: { base: [10, 12], desktop: [10, 13] }
  } as const

  const rem = (px: number): string => `calc(${px / 16}rem * var(--rem-scale))`
  const pair = (sizes: readonly [number, number]): string =>
    `font-size: ${rem(sizes[0])}; line-height: ${rem(sizes[1])};`

  for (const [role, sizes] of Object.entries(ROLES)) {
    it(`text-${role} is ${sizes.base.join('/')} on a phone and a tablet, and ${sizes.desktop.join('/')} on a desktop`, () => {
      const spacing = 'spacing' in sizes ? ` letter-spacing: ${sizes.spacing};` : ''

      expect(flat(utilityBlock(`text-${role}`))).toBe(
        `${pair(sizes.base)}${spacing} @variant desktop { ${pair(sizes.desktop)} }`
      )
    })
  }

  it('sets no weight, which stays font-*', () => {
    for (const role of Object.keys(ROLES)) {
      expect(utilityBlock(`text-${role}`)).not.toContain('font-weight')
    }
  })
})
