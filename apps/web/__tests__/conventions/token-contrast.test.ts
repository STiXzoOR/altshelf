import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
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
  // The phone bar and the chip (2026-09-07): the wordmark and the chip's words on their opaque grounds, and the
  // chip's glyph in the key colour.
  ['--foreground', '--bar'],
  ['--foreground', '--chip'],
  ['--primary', '--chip'],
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

describe('the tinted pill', () => {
  // The App Store's pill is the key colour as words on 6 % of itself, 10 % under the pointer, and the alphas ×1.33
  // in dark (§20.6). AltStore's web teal reached 4.48 on that tint over the App Store's page ground, so the light
  // key colour sits one step darker in lightness than the site's own; the eye does not tell them apart, and the
  // pill reaches AA at rest and under the pointer in both schemes.
  const ALPHAS = { light: [0.06, 0.1], dark: [0.08, 0.133] } as const

  for (const scheme of ['light', 'dark'] as const) {
    for (const alpha of ALPHAS[scheme]) {
      it(`--primary on ${alpha} of itself over --background, ${scheme}`, () => {
        const tokens = tokensOf(css, scheme)
        const primary = tokenOf(tokens, '--primary')
        const tint = primary.replace(/\)\s*$/, ` / ${alpha})`)
        const ground = tokenOf(tokens, '--background')

        expect(contrast(primary, tint, ground)).toBeGreaterThanOrEqual(4.5)
      })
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
        { name: 'the current glyph on its selection', colour: tokenOf(tokens, '--primary'), ground: 0.1, floor: 3 },
        { name: 'a quiet glyph', colour: tokenOf(tokens, '--muted-foreground'), ground: 0.1, floor: 3 }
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

  for (const ground of GROUNDS) {
    const tokens = tokensOf(css, ground.scheme)

    it(`the chosen segment on its track, with its word at AA, ${ground.name}`, () => {
      const track = flatten(tokenOf(tokens, '--secondary'), ground.page)

      expect(stops(ground.scheme)).toHaveLength(2)
      for (const stop of stops(ground.scheme)) {
        expect(contrast(stop, track), stop).toBeGreaterThanOrEqual(1.2)
        expect(contrast(tokenOf(tokens, '--foreground'), stop), stop).toBeGreaterThanOrEqual(4.5)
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

  it('the search field on the phone’s menu, dark', () => {
    const tokens = tokensOf(css, 'dark')
    const menu = flatten(tokenOf(tokens, '--sidebar'), tokenOf(tokens, '--bar'))

    expect(contrast(tokenOf(tokens, '--muted'), menu)).toBeGreaterThanOrEqual(1.2)
  })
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
