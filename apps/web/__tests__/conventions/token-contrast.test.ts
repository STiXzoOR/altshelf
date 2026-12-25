import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { tintPair } from '@/lib/tint'
import {
  alphaOf,
  blockIn,
  contrast,
  flatten,
  srgb,
  stripComments,
  tokenOf,
  tokensInMedia,
  tokensOf
} from './helpers/css'

/**
 * Token contrast, per spec §8.3 and §7.11.
 *
 * §8.3 asked for "every foreground on every ground passes AA in both schemes", and for a while that could not hold,
 * because §8.3 also required Apple's measured values verbatim and three of them do not reach 4.5:1.
 *
 * ADR 0035 removed the reason to hold them. The secondary label now runs at alpha 0.75 in light rather than Apple's
 * 0.6 — 5.15 on the page and 4.82 on the grouped surface, against 3.44 and 3.29 before — and the dark scheme was
 * already past AA at 0.6. That leaves two measured values under the line, both of them colours rather than alphas:
 *
 * - Primary text, secondary labels, interactive foregrounds and every on-colour pair must reach AA.
 * - `systemRed` is held to a 3:1 floor, named below with its reason.
 * - `prefers-contrast: more` must lift the secondary label further still, which is what a reader who asked for more
 *   contrast actually gets.
 *
 * Do not relax an AA pair to make a change pass. Move it here only with a reason, or fix the colour.
 */

const root = join(import.meta.dirname, '../../../..')
const css = readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8')

/** The page ground per scheme, which every translucent surface is resolved against. */
const PAGE = { light: '#f5f5f7', dark: '#151515' } as const

/** The dark page under the iPhone and iPad chromes (redesign §4.2). */
const PHONE_DARK = '#000000'

/** Pairs the interface actually paints. Scoring combinations nothing renders would fail and mean nothing. */
const AA_PAIRS = [
  ['--foreground', '--background'],
  ['--foreground', '--card'],
  ['--foreground', '--popover'],
  ['--foreground', '--muted'],
  ['--secondary-foreground', '--secondary'],
  ['--accent-foreground', '--accent'],
  ['--primary', '--background'],
  ['--primary-foreground', '--primary'],
  ['--sidebar-foreground', '--sidebar'],
  ['--sidebar-accent-foreground', '--sidebar-accent'],
  ['--sidebar-primary-foreground', '--sidebar-primary'],
  ['--muted-foreground', '--background'],
  ['--muted-foreground', '--card'],
  ['--muted-foreground', '--muted'],
  ['--muted-foreground', '--accent'],
  ['--muted-foreground', '--popover'],
  ['--primary', '--popover'],
  ['--primary', '--muted'],
  ['--foreground', '--footer'],
  ['--muted-foreground', '--footer'],
  ['--ribbon-foreground', '--background'],
  ['--primary', '--card'],
  // The publisher-colour pair at its default, which is what a hero with no tint paints (ADR 0040). A page that sets
  // a real tint chooses the foreground through `tintPair`, which is held to the same line in its own test.
  ['--tint-foreground', '--tint']
] as const

/**
 * The measured Apple values that do not reach AA, held to 3:1 and listed one by one so the exception cannot be
 * widened without editing this table.
 */
const IOS_FLOOR = [
  {
    foreground: '--destructive',
    background: '--background',
    why:
      'iOS systemRed, #ff3b30. Destructive text is never the only signal for an action: the word says so too, per ' +
      "DESIGN.md's copy rules."
  }
] as const

describe.each(['light', 'dark'] as const)('%s scheme', (scheme) => {
  const tokens = tokensOf(css, scheme)

  describe('pairs that must reach AA', () => {
    for (const [foreground, background] of AA_PAIRS) {
      it(`${foreground} on ${background}`, () => {
        expect(contrast(tokenOf(tokens, foreground), tokenOf(tokens, background), PAGE[scheme])).toBeGreaterThanOrEqual(
          4.5
        )
      })
    }
  })

  describe('the measured Apple values, held to 3:1', () => {
    for (const pair of IOS_FLOOR) {
      it(`${pair.foreground} on ${pair.background} — ${pair.why}`, () => {
        expect(
          contrast(tokenOf(tokens, pair.foreground), tokenOf(tokens, pair.background), PAGE[scheme])
        ).toBeGreaterThanOrEqual(3)
      })
    }
  })
})

describe('the dark scheme under the iPhone and iPad chromes', () => {
  // The dark tokens on a black page. The pairs on `--background` and `--card` change their ground outright, and the
  // ones on a translucent fill change what shows through it, so every pair is scored again.
  const tokens = {
    ...tokensOf(css, 'dark'),
    ...tokensInMedia(css, 'not ((width >= 1000px) and (hover: hover) and (pointer: fine))', 'dark')
  }

  it('paints the page black', () => {
    expect(srgb(tokenOf(tokens, '--background'))).toEqual(srgb(PHONE_DARK))
  })

  for (const [foreground, background] of AA_PAIRS) {
    it(`${foreground} on ${background}`, () => {
      expect(contrast(tokenOf(tokens, foreground), tokenOf(tokens, background), PHONE_DARK)).toBeGreaterThanOrEqual(4.5)
    })
  }

  for (const pair of IOS_FLOOR) {
    it(`${pair.foreground} on ${pair.background}, held to 3:1`, () => {
      expect(
        contrast(tokenOf(tokens, pair.foreground), tokenOf(tokens, pair.background), PHONE_DARK)
      ).toBeGreaterThanOrEqual(3)
    })
  }
})

/** The focus ring (redesign §7.9), a line and not a word, so WCAG 1.4.11's 3:1 against what lies beside it. */
describe('the focus ring', () => {
  const phone = tokensInMedia(css, 'not ((width >= 1000px) and (hover: hover) and (pointer: fine))', 'dark')
  const SCHEMES = [
    { name: 'light', page: PAGE.light, tokens: tokensOf(css, 'light') },
    { name: 'dark', page: PAGE.dark, tokens: tokensOf(css, 'dark') },
    { name: 'dark, on a phone', page: PHONE_DARK, tokens: { ...tokensOf(css, 'dark'), ...phone } }
  ]

  for (const scheme of SCHEMES) {
    for (const ground of ['--background', '--card', '--popover', '--muted', '--sidebar', '--footer']) {
      it(`--ring against ${ground}, ${scheme.name}`, () => {
        const ring = contrast(tokenOf(scheme.tokens, '--ring'), tokenOf(scheme.tokens, ground), scheme.page)
        expect(ring).toBeGreaterThanOrEqual(3)
      })
    }
  }

  it('is white on artwork, which reads on every colour a publisher is allowed and on the lightest header', () => {
    for (const hue of Array.from({ length: 24 }, (_, index) => index * 15)) {
      const tint = tintPair(`oklch(0.9 0.3 ${hue})`)?.tint ?? ''
      expect(contrast('oklch(1 0 0)', tint), tint).toBeGreaterThanOrEqual(3)
    }
    // A header over white art: a quarter of black for its veil, and the shade at its thinnest, 40 %.
    const header = flatten('oklch(0 0 0 / 0.4)', flatten('oklch(0 0 0 / 0.25)', '#ffffff'))
    expect(contrast('oklch(1 0 0)', header)).toBeGreaterThanOrEqual(3)
  })
})

describe('a label that warns', () => {
  const phone = tokensInMedia(css, 'not ((width >= 1000px) and (hover: hover) and (pointer: fine))', 'dark')
  const SCHEMES = {
    light: tokensOf(css, 'light'),
    dark: tokensOf(css, 'dark'),
    'dark, on a phone': { ...tokensOf(css, 'dark'), ...phone }
  }

  for (const [scheme, tokens] of Object.entries(SCHEMES)) {
    for (const under of ['--background', '--card']) {
      it(`--warning on --warning-tint over ${under}, ${scheme}`, () => {
        const ground = tokenOf(tokens, under)
        expect(
          contrast(tokenOf(tokens, '--warning'), tokenOf(tokens, '--warning-tint'), ground)
        ).toBeGreaterThanOrEqual(4.5)
      })
    }
  }
})

describe('the tinted pill', () => {
  // The key colour as words on 12 % of itself, 16 under the pointer, and 17 and 21 in dark: as strong as approved, and
  // no stronger under the pointer than AA allows on either ground a row lies on.
  const button = readFileSync(join(root, 'packages/ui/src/components/button.tsx'), 'utf8')
  const pill = /^ *pill: '(.*bg-primary.*)',$/m.exec(button)?.[1] ?? ''
  const alphaOf = (pattern: RegExp): number => Number(pattern.exec(pill)?.[1]) / 100
  const ALPHAS = {
    light: [alphaOf(/ bg-primary\/(\d+)/), alphaOf(/ hover:bg-primary\/(\d+)/)],
    dark: [alphaOf(/dark:bg-primary\/(\d+)/), alphaOf(/dark:hover:bg-primary\/(\d+)/)]
  }

  it('is as strong as approved', () => {
    expect(ALPHAS).toEqual({ light: [0.12, 0.16], dark: [0.17, 0.21] })
  })

  for (const scheme of ['light', 'dark'] as const) {
    for (const alpha of ALPHAS[scheme]) {
      for (const under of ['--background', '--card']) {
        it(`--primary on ${alpha} of itself over ${under}, ${scheme}`, () => {
          const tokens = tokensOf(css, scheme)
          const primary = tokenOf(tokens, '--primary')
          const tint = primary.replace(/\)\s*$/, ` / ${alpha})`)

          expect(contrast(primary, tint, tokenOf(tokens, under))).toBeGreaterThanOrEqual(4.5)
        })
      }
    }
  }
})

/**
 * The materials (redesign §4.2). A fill is a gradient over something nobody can predict, so each end of it is scored
 * over pure white and pure black, which no page and no artwork is worse than.
 */
describe('the materials', () => {
  const declarations = stripComments(css)

  /** One of a material's locals, as a scheme sees it. A material with no dark block is the same in both. */
  function localOf(material: string, name: string, scheme: 'light' | 'dark'): string {
    const block = blockIn(declarations, `@utility ${material}`)
    const read = (text: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(text)?.[1]
    const isPaired = scheme === 'dark' && block.includes('&:is(.dark *)')
    const value = (isPaired ? read(blockIn(block, '&:is(.dark *)')) : undefined) ?? read(block)
    if (value === undefined) {
      throw new Error(`${material} declares no ${name}`)
    }
    return value
  }

  const stopsOf = (fill: string): string[] => fill.match(/oklch\([^)]*\)/g) ?? []

  it('reads both ends of a fill, in both schemes', () => {
    expect(stopsOf(localOf('material-glass', '--material-fill', 'light'))).toHaveLength(2)
    expect(localOf('material-glass', '--material-solid', 'dark')).not.toBe(
      localOf('material-glass', '--material-solid', 'light')
    )
  })

  it("every material's solid fallback keeps its words at AA", () => {
    for (const scheme of ['light', 'dark'] as const) {
      const tokens = tokensOf(css, scheme)
      const solid = localOf('material-glass', '--material-solid', scheme)

      for (const label of ['--foreground', '--popover-foreground', '--muted-foreground']) {
        expect(contrast(tokenOf(tokens, label), solid), `${label} on solid glass, ${scheme}`).toBeGreaterThanOrEqual(
          4.5
        )
      }
    }

    // Opaque, so the artwork under it does not matter: 8.46 over white art as over any other.
    expect(contrast('oklch(1 0 0)', localOf('material-clear', '--material-solid', 'light'))).toBeGreaterThanOrEqual(4.5)
  })

  for (const scheme of ['light', 'dark'] as const) {
    // The store pill in a page's title is the first of these two: glass, over a hero's artwork on a phone, with a word and
    // a chevron in the label colour and nothing else.
    for (const material of ['material-glass', 'material-glass-thick']) {
      it(`--foreground on ${material} reaches AA over white and over black, ${scheme}`, () => {
        const label = tokenOf(tokensOf(css, scheme), '--foreground')

        for (const stop of stopsOf(localOf(material, '--material-fill', scheme))) {
          for (const behind of ['#ffffff', '#000000']) {
            expect(contrast(label, stop, behind), `${stop} over ${behind}`).toBeGreaterThanOrEqual(4.5)
          }
        }
      })
    }

    // A glass control over a page's wash shows its ring inside itself. The wash is under a veil, over white or black.
    it(`--ring on material-glass over the page's wash, ${scheme}`, () => {
      const veil = /--ambient-veil:\s*([^;]+);/.exec(
        scheme === 'light'
          ? blockIn(declarations, '@utility ambient-veil')
          : blockIn(blockIn(declarations, '@utility ambient-veil'), '&:is(.dark *)')
      )?.[1]
      for (const stop of stopsOf(localOf('material-glass', '--material-fill', scheme))) {
        for (const wash of ['#ffffff', '#000000']) {
          const glass = flatten(stop, flatten(veil ?? '', wash))
          expect(
            contrast(tokenOf(tokensOf(css, scheme), '--ring'), glass),
            `${stop} over ${wash}`
          ).toBeGreaterThanOrEqual(3)
        }
      }
    })

    it(`--primary-foreground on material-tinted reaches AA at both ends, ${scheme}`, () => {
      const label = tokenOf(tokensOf(css, scheme), '--primary-foreground')

      for (const stop of stopsOf(localOf('material-tinted', '--material-fill', scheme))) {
        expect(contrast(label, stop), stop).toBeGreaterThanOrEqual(4.5)
      }
    })
  }

  /**
   * The bars and the sidebar (the plan's amendment 38). A page of any brightness scrolls behind them, so every word on
   * one reaches 4.5:1 and every glyph 3:1 with black and with white behind the glass. The sidebar's panel on an iPad
   * is the same sidebar in thick glass.
   */
  /** A Tailwind colour with an opacity, `bg-foreground/10`: a share of the token's own alpha. */
  const shareOf = (colour: string, share: number): string =>
    colour.replace(/( \/ [\d.]+)?\)$/, ` / ${alphaOf(colour) * share})`)

  for (const scheme of ['light', 'dark'] as const) {
    for (const material of ['material-bar', 'material-glass-thick']) {
      const tokens = tokensOf(css, scheme)
      const foreground = tokenOf(tokens, '--foreground')
      const PARTS = [
        { name: 'a word at rest', colour: foreground, ground: 0, floor: 4.5 },
        { name: 'the current word on its selection', colour: foreground, ground: 0.1, floor: 4.5 },
        { name: 'a quiet word', colour: shareOf(foreground, 0.75), ground: 0, floor: 4.5 },
        { name: 'the search field’s placeholder', colour: shareOf(foreground, 0.75), ground: 0.06, floor: 4.5 },
        { name: 'a glyph in the key colour', colour: tokenOf(tokens, '--primary'), ground: 0, floor: 3 },
        { name: 'the focus ring', colour: tokenOf(tokens, '--ring'), ground: 0.1, floor: 3 },
        { name: 'the current glyph on its selection', colour: tokenOf(tokens, '--primary'), ground: 0.1, floor: 3 },
        { name: 'a quiet glyph', colour: tokenOf(tokens, '--muted-foreground'), ground: 0.1, floor: 3 },
        // What a dialog says of itself, a sheet's headings and a menu's labels. A bar has none.
        ...(material === 'material-glass-thick'
          ? [{ name: 'a secondary word', colour: tokenOf(tokens, '--muted-foreground'), ground: 0, floor: 4.5 }]
          : [])
      ]

      for (const part of PARTS) {
        it(`${part.name} on ${material} reads over white and over black, ${scheme}`, () => {
          for (const stop of stopsOf(localOf(material, '--material-fill', scheme))) {
            for (const behind of ['#ffffff', '#000000']) {
              const glass = flatten(stop, behind)
              const ground = shareOf(foreground, part.ground)
              expect(contrast(part.colour, ground, glass), `${stop} over ${behind}`).toBeGreaterThanOrEqual(part.floor)
            }
          }
        })
      }
    }
  }

  // The two shades the design lays over artwork (the plan's amendment 35): a card's stops at 62 % black, and a header's
  // foot at 72. White art is the worst there is, and clear glass brings the rest of the dark itself.
  for (const shade of [0.62, 0.72]) {
    it(`white words on clear glass reach AA over white art under a ${shade * 100} % shade`, () => {
      const art = flatten(`oklch(0 0 0 / ${shade})`, '#ffffff')
      const under = flatten(localOf('material-clear', '--material-shade', 'light'), art)

      for (const stop of stopsOf(localOf('material-clear', '--material-fill', 'light'))) {
        expect(contrast('oklch(1 0 0)', stop, under), stop).toBeGreaterThanOrEqual(4.5)
      }
    })
  }
})

/**
 * White words on a card's own wash, over the worst picture a publisher can send: a white one (the plan's amendment 35).
 * The wash darkens it, the publisher's colour shows through, and the shade rises from the card's foot to 62 % black.
 */
describe('a card over white art', () => {
  const fill = blockIn(stripComments(css), '@utility hero-fill')
  const numberIn = (pattern: RegExp): number => Number(pattern.exec(fill)?.[1])
  const grey = Math.round(numberIn(/brightness\(([\d.]+)\)/) * 255)
  const alpha = numberIn(/opacity:\s*([\d.]+)/)

  /** The grounds a card stands on: the stylesheet's own, which nothing darkens, and the lightest each hue is allowed. */
  const TINTS = [
    tokenOf(tokensOf(css, 'light'), '--tint'),
    ...['oklch(0.48 0.0855 198.88)', 'oklch(1 0 0)', 'oklch(0.9 0.17 95)', 'oklch(0.7 0.2 40)'].map(
      (colour) => tintPair(colour)?.tint ?? ''
    )
  ]

  const card = readFileSync(join(root, 'apps/web/components/storefront/editorial-card.tsx'), 'utf8')
  const wordsOf = (slot: string): string =>
    `oklch(1 0 0 / ${Number(new RegExp(`slot='${slot}'[^>]*text-white/(\\d+)`).exec(card)?.[1]) / 100})`

  const underWords = (tint: string, shade: number): string => {
    const wash = flatten(`rgb(${grey} ${grey} ${grey} / ${alpha})`, tint)
    return flatten(`oklch(0 0 0 / ${shade})`, wash)
  }

  it('its eyebrow reaches AA where the shade is thinnest, and its line where it starts', () => {
    // A fifth of black is what is left of the shade behind the eyebrow, at the top of the words.
    for (const tint of TINTS) {
      expect(contrast(wordsOf('editorial-card-eyebrow'), underWords(tint, 0.2)), tint).toBeGreaterThanOrEqual(4.5)
      // The line is under the headline, in the lower three fifths, where the shade is a third at least.
      expect(contrast(wordsOf('editorial-card-blurb'), underWords(tint, 0.34)), tint).toBeGreaterThanOrEqual(4.5)
    }
  })

  it("a wide card's shade starts from nothing beside the picture, and is whole where the words start", () => {
    const shade = /slot='editorial-card-shade'[^>]*?className=\{cn\(\s*'([^']*)'/.exec(card)?.[1] ?? ''
    const mask = /mask-\[linear-gradient\(90deg,transparent_(\d+)%,black_(\d+)%\)\]/.exec(shade)
    const columns = /'grid grid-cols-\[minmax\(0,([\d.]+)fr\)_minmax\(340px,1fr\)\]/.exec(card)
    const picture = Number(columns?.[1])
    const [from, to] = [Number(mask?.[1]), Number(mask?.[2])]

    expect(to).toBeLessThanOrEqual((100 * picture) / (picture + 1))
    // Over a quarter of the card at least, or the fade is an edge again.
    expect(to - from).toBeGreaterThanOrEqual(25)

    // The shade over a whole Today card: what is left of it at a height, 0 at the foot.
    const stops =
      /bg-\[linear-gradient\(0deg,oklch\(0_0_0\/([\d.]+)\),oklch\(0_0_0\/([\d.]+)\)_(\d+)%,transparent\)\]/.exec(shade)
    const [foot, middle, at] = [Number(stops?.[1]), Number(stops?.[2]), Number(stops?.[3]) / 100]
    const left = (height: number): number =>
      height < at ? foot + ((middle - foot) * height) / at : (middle * (1 - height)) / (1 - at)

    // The tallest words, a story's five lines, two of its text and a row of labels, reach 330 of the card's 400, and their
    // text 180.
    for (const tint of TINTS) {
      expect(contrast(wordsOf('editorial-card-eyebrow'), underWords(tint, left(0.83))), tint).toBeGreaterThanOrEqual(
        4.5
      )
      expect(contrast(wordsOf('editorial-card-blurb'), underWords(tint, left(0.45))), tint).toBeGreaterThanOrEqual(4.5)
      expect(contrast('oklch(1 0 0)', underWords(tint, left(0.25))), tint).toBeGreaterThanOrEqual(4.5)
    }
  })

  it("its lockup's labels and its clear pill reach AA at the foot", () => {
    const clear = blockIn(stripComments(css), '@utility material-clear')
    const shade = /--material-shade:\s*([^;]+);/.exec(clear)?.[1] ?? ''
    const stops = (/--material-fill:\s*([^;]+);/.exec(clear)?.[1] ?? '').match(/oklch\([^)]*\)/g) ?? []

    expect(stops).toHaveLength(2)
    for (const tint of TINTS) {
      const foot = underWords(tint, 0.5)
      expect(contrast('oklch(1 0 0)', 'oklch(1 0 0 / 0.12)', foot), tint).toBeGreaterThanOrEqual(4.5)
      for (const stop of stops) {
        expect(contrast('oklch(1 0 0)', stop, flatten(shade, foot)), tint).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})

/**
 * The same words on a card whose publisher chose a colour, which its picture lights (`hero-glow`). A dodge only ever
 * brightens, and the brighter the picture the more, so a white one is the worst again.
 */
describe('a card lit by white art', () => {
  const glow = blockIn(stripComments(css), '@utility hero-glow')
  /** What the filter leaves of white: it is drawn towards the middle grey first, and darkened then. */
  const drawn = Number(/contrast\(([\d.]+)\) brightness/.exec(glow)?.[1])
  const light = (0.5 + drawn / 2) * Number(/brightness\(([\d.]+)\)/.exec(glow)?.[1])
  const alpha = Number(/opacity:\s*([\d.]+)/.exec(glow)?.[1])

  /** `color-dodge` as the compositing specification has it: the ground over what the light leaves. */
  const lit = (tint: string): string => {
    const parts = srgb(tint).map((part) => {
      const ground = part / 255
      return ground * (1 - alpha) + Math.min(1, ground / (1 - light)) * alpha
    })
    return `rgb(${parts.map((part) => Math.round(part * 255)).join(' ')})`
  }
  /** Every hue as light as a tint is allowed, and as vivid as sRGB holds it, and white itself. */
  const TINTS = [
    'oklch(1 0 0)',
    ...Array.from({ length: 24 }, (_, index) => `oklch(0.9 0.3 ${index * 15})`),
    ...Array.from({ length: 24 }, (_, index) => `oklch(0.7 0.1 ${index * 15})`)
  ].map((colour) => tintPair(colour)?.tint ?? '')
  const under = (tint: string, shade: number): string => flatten(`oklch(0 0 0 / ${shade})`, lit(tint))

  const clear = blockIn(stripComments(css), '@utility material-clear')
  const under50 = /--material-shade:\s*([^;]+);/.exec(clear)?.[1] ?? ''
  const stops = (/--material-fill:\s*([^;]+);/.exec(clear)?.[1] ?? '').match(/oklch\([^)]*\)/g) ?? []

  it('keeps its eyebrow, its line, its labels and its pill at AA', () => {
    expect(glow).toContain('mix-blend-mode: color-dodge;')
    expect(stops).toHaveLength(2)
    for (const tint of TINTS) {
      // The shades are those of a card over white art, above.
      expect(contrast('oklch(1 0 0 / 0.85)', under(tint, 0.2)), tint).toBeGreaterThanOrEqual(4.5)
      expect(contrast('oklch(1 0 0 / 0.8)', under(tint, 0.34)), tint).toBeGreaterThanOrEqual(4.5)
      expect(contrast('oklch(1 0 0)', 'oklch(1 0 0 / 0.12)', under(tint, 0.5)), tint).toBeGreaterThanOrEqual(4.5)
      for (const stop of stops) {
        expect(contrast('oklch(1 0 0)', stop, flatten(under50, under(tint, 0.5))), tint).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})

/**
 * A source's spotlight (the plan's amendment 35). Its picture stands beside its words and never under them, so the worst
 * they can lie on is the lightest colour a publisher is allowed, white included, under the shade the component names.
 */
describe('a spotlight on the lightest colours', () => {
  const spotlight = readFileSync(join(root, 'apps/web/components/storefront/source-spotlight.tsx'), 'utf8')
  const shades = /bg-\[linear-gradient\(0deg,oklch\(0_0_0\/([\d.]+)\),oklch\(0_0_0\/([\d.]+)\)\)\]/.exec(spotlight)
  const thinnest = Math.min(Number(shades?.[1]), Number(shades?.[2]))
  const clear = blockIn(stripComments(css), '@utility material-clear')
  const underGlass = /--material-shade:\s*([^;]+);/.exec(clear)?.[1] ?? ''
  const stops = (/--material-fill:\s*([^;]+);/.exec(clear)?.[1] ?? '').match(/oklch\([^)]*\)/g) ?? []
  const TINTS = ['oklch(1 0 0)', ...Array.from({ length: 24 }, (_, index) => `oklch(0.9 0.3 ${index * 15})`)].map(
    (colour) => tintPair(colour)?.tint ?? ''
  )

  it('keeps its words, its labels and its clear pills at AA', () => {
    expect(thinnest).toBeGreaterThan(0)
    expect(stops).toHaveLength(2)
    for (const tint of TINTS) {
      const ground = flatten(`oklch(0 0 0 / ${thinnest})`, tint)
      expect(contrast('oklch(1 0 0 / 0.8)', ground), tint).toBeGreaterThanOrEqual(4.5)
      expect(contrast('oklch(1 0 0)', 'oklch(1 0 0 / 0.12)', ground), tint).toBeGreaterThanOrEqual(4.5)
      for (const stop of stops) {
        expect(contrast('oklch(1 0 0)', stop, flatten(underGlass, ground)), tint).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})

/**
 * A product header over the worst icon a publisher can send, a white one (the plan's amendment 35). The numbers are read
 * from the component, so a thinner shade fails here.
 */
describe('a header over white art', () => {
  const header = readFileSync(join(root, 'apps/web/components/storefront/hero-frame.tsx'), 'utf8')
  const shadeOf = (pattern: RegExp): number => Number(pattern.exec(header)?.[1]) / 100
  const veil = shadeOf(/bg-black\/(\d+)/)
  const top = shadeOf(/from-black\/(\d+)/)
  const foot = shadeOf(/to-black\/(\d+)/)

  /** The ground at a height, 0 at the top and 1 at the foot: every layer `hero.test.tsx` says lies under the words. */
  const groundAt = (height: number): string =>
    flatten(`oklch(0 0 0 / ${top + (foot - top) * height})`, flatten(`oklch(0 0 0 / ${veil})`, '#ffffff'))

  const clear = blockIn(stripComments(css), '@utility material-clear')
  const under = /--material-shade:\s*([^;]+);/.exec(clear)?.[1] ?? ''
  const stops = (/--material-fill:\s*([^;]+);/.exec(clear)?.[1] ?? '').match(/oklch\([^)]*\)/g) ?? []

  it('starts its shade at 40 % and ends it at 72', () => {
    expect([top, foot]).toEqual([0.4, 0.72])
  })

  it('a white glyph on a round button reaches 3:1 at the very top', () => {
    expect(stops).toHaveLength(2)
    for (const stop of stops) {
      expect(contrast('oklch(1 0 0)', stop, flatten(under, groundAt(0))), stop).toBeGreaterThanOrEqual(3)
    }
  })

  it('the name and the quieter lines under it reach AA from a third of the way down, where a desktop starts them', () => {
    expect(contrast('oklch(1 0 0)', groundAt(1 / 3))).toBeGreaterThanOrEqual(4.5)
    expect(contrast('oklch(1 0 0 / 0.8)', groundAt(1 / 3))).toBeGreaterThanOrEqual(4.5)
  })

  /**
   * What `saturate()` does to a colour, by the matrix the filter names. It is on the whole field, so it comes after the
   * veil and the shade, and leaves a grey exactly where they put it.
   */
  const saturated = (colour: string, amount: number): string => {
    const parts = srgb(colour).map((part) => part / 255)
    const luma = 0.213 * (parts[0] ?? 0) + 0.715 * (parts[1] ?? 0) + 0.072 * (parts[2] ?? 0)
    const raised = parts.map((part) => Math.round(Math.min(1, Math.max(0, luma + amount * (part - luma))) * 255))
    return `rgb(${raised.join(' ')})`
  }
  /** The two strengths, with a publisher's colour and without one. */
  const strengths = [...header.matchAll(/saturate-(\d+)/g)].map((match) => Number(match[1]) / 100)
  const share = shadeOf(/bg-tint\/(\d+)/)
  const HUES = Array.from({ length: 24 }, (_, index) => index * 15)
  /** Where the lowest header starts its name, and the quieter lines under it. */
  const NAME = 0.26
  const QUIET = 0.41

  it('a white icon is left as the shade puts it, however much colour is given back', () => {
    for (const amount of strengths) {
      expect(contrast('oklch(1 0 0)', saturated(groundAt(1 / 3), amount))).toBeCloseTo(
        contrast('oklch(1 0 0)', groundAt(1 / 3)),
        1
      )
    }
  })

  it('an icon of any hue, vivid or pale, keeps the words at AA, whether or not its publisher gave a colour', () => {
    const withTint = Math.max(...strengths)
    const without = Math.min(...strengths)
    const over = (height: number, colour: string): string =>
      flatten(`oklch(0 0 0 / ${top + (foot - top) * height})`, flatten(`oklch(0 0 0 / ${veil})`, colour))

    expect(strengths).toHaveLength(2)
    expect(share).toBeGreaterThan(0)
    for (const hue of HUES) {
      const tint = srgb(tintPair(`oklch(0.65 0.2 ${hue})`)?.tint ?? '')
      for (const lightness of [0.55, 0.7, 0.85]) {
        const icon = srgb(`oklch(${lightness} 0.25 ${hue})`)
        const mixed = icon.map((part, index) => Math.round(part * (1 - share) + (tint[index] ?? 0) * share))
        for (const [ground, amount] of [
          [`rgb(${mixed.join(' ')})`, withTint],
          [`rgb(${icon.join(' ')})`, without]
        ] as const) {
          const name = `${ground} at hue ${hue}`
          expect(contrast('oklch(1 0 0)', saturated(over(NAME, ground), amount)), name).toBeGreaterThanOrEqual(4.5)
          expect(contrast('oklch(1 0 0 / 0.8)', saturated(over(QUIET, ground), amount)), name).toBeGreaterThanOrEqual(
            4.5
          )
        }
      }
    }
  })

  it('the words on Get reach AA from half way down', () => {
    for (const stop of stops) {
      expect(contrast('oklch(1 0 0)', stop, flatten(under, groundAt(0.5))), stop).toBeGreaterThanOrEqual(4.5)
    }
  })
})

/** The page's title on the wash, over the worst artwork for each scheme: black in light, white in dark. */
describe('a page title on the wash', () => {
  const veil = blockIn(stripComments(css), '@utility ambient-veil')
  const veils = [...veil.matchAll(/--ambient-veil:\s*([^;]+);/g)].map((match) => match[1] ?? '')

  for (const [index, scheme] of (['light', 'dark'] as const).entries()) {
    it(`reaches 3:1 where the wash is strongest, ${scheme}`, () => {
      const ground = flatten(veils[index] ?? '', scheme === 'light' ? '#000000' : '#ffffff')

      expect(contrast(tokenOf(tokensOf(css, scheme), '--foreground'), ground)).toBeGreaterThanOrEqual(3)
    })
  }
})

/**
 * A surface that has to be seen against what it lies on. The dark card is opaque since 2026-12-23, so it no longer lifts
 * whatever is under it, and a control that is not on the page itself needs a fill that does.
 */
describe('a control stands out from what is behind it', () => {
  const thumb = blockIn(stripComments(css), '@utility material-thumb')
  const fills = [...thumb.matchAll(/--material-fill:\s*([^;]+);/g)].map((match) => match[1] ?? '')
  const stops = (scheme: 'light' | 'dark'): string[] =>
    (fills[scheme === 'light' ? 0 : 1] ?? '').match(/oklch\([^)]*\)/g) ?? []

  const GROUNDS = [
    { name: 'light', scheme: 'light', page: PAGE.light },
    { name: 'dark on a desktop', scheme: 'dark', page: PAGE.dark },
    { name: 'dark on a phone and a tablet', scheme: 'dark', page: PHONE_DARK }
  ] as const

  /** Both ends of the glass a segmented control's track is, over the page. */
  const tracks = (scheme: 'light' | 'dark', page: string): string[] => {
    const glass = blockIn(stripComments(css), '@utility material-glass')
    const trackFills = [...glass.matchAll(/--material-fill:\s*([^;]+);/g)].map((match) => match[1] ?? '')
    return ((trackFills[scheme === 'light' ? 0 : 1] ?? '').match(/oklch\([^)]*\)/g) ?? []).map((stop) =>
      flatten(stop, page)
    )
  }

  for (const ground of GROUNDS) {
    const tokens = tokensOf(css, ground.scheme)

    it(`the chosen segment's word on its thumb reaches AA, and the others' on the track, ${ground.name}`, () => {
      const word = tokenOf(tokens, '--foreground')

      expect(stops(ground.scheme)).toHaveLength(2)
      expect(tracks(ground.scheme, ground.page)).toHaveLength(2)
      for (const under of [...stops(ground.scheme), ...tracks(ground.scheme, ground.page)]) {
        expect(contrast(word, under), under).toBeGreaterThanOrEqual(4.5)
      }
    })
  }

  // In light the approved thumb is white on glass that is nearly white: its depth and its word's weight tell it apart
  // there (`segmented.test.tsx`), and its fill does in dark.
  for (const ground of GROUNDS.filter((each) => each.scheme === 'dark')) {
    it(`the chosen segment stands out from its glass track, ${ground.name}`, () => {
      for (const stop of stops(ground.scheme)) {
        for (const track of tracks(ground.scheme, ground.page)) {
          expect(contrast(stop, track), `${stop} on ${track}`).toBeGreaterThanOrEqual(1.2)
        }
      }
    })
  }

  for (const ground of GROUNDS.filter((each) => each.scheme === 'dark')) {
    it(`the search field on the sidebar, ${ground.name}`, () => {
      const tokens = tokensOf(css, ground.scheme)
      const sidebar = flatten(tokenOf(tokens, '--sidebar'), ground.page)

      expect(contrast(tokenOf(tokens, '--muted'), sidebar)).toBeGreaterThanOrEqual(1.2)
    })
  }
})

describe('the accessible path', () => {
  it('increased contrast lifts the secondary label to AA in both schemes', () => {
    // The mitigation for the IOS_FLOOR deviation above. If this ever stops holding, the deviation has no remedy and
    // the measured values have to be revisited.
    for (const scheme of ['light', 'dark'] as const) {
      const raised = tokenOf(tokensInMedia(css, 'prefers-contrast: more', scheme), '--muted-foreground')
      const ground = tokenOf(tokensOf(css, scheme), '--background')

      expect(contrast(raised, ground, PAGE[scheme])).toBeGreaterThanOrEqual(4.5)
    }
  })
})
