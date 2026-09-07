import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contrast, tokenOf, tokensInMedia, tokensOf } from './helpers/css'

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
