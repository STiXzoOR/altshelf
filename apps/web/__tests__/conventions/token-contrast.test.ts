import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contrast, tokenOf, tokensInMedia, tokensOf } from './helpers/css'

/**
 * Token contrast, per spec §8.3 and §7.11.
 *
 * §8.3 asked for "every foreground on every ground passes AA in both schemes". Writing the test showed that cannot be
 * true while §8.3 also requires the M8 measurements verbatim, because three of Apple's own values do not reach 4.5:1.
 * iOS `secondaryLabel` scores 3.44 on white, `systemRed` 3.57, and the key colour on the grouped-surface tint 4.34.
 * Parity with the Astro site binds those values until it retires, so this file records the real contract instead of
 * the aspirational one:
 *
 * - Primary text, interactive foregrounds and every on-colour pair must reach AA. These are ours to choose.
 * - The three Apple values are held to a 3:1 floor and named individually below, each with its reason.
 * - `prefers-contrast: more` must lift the secondary label to AA, which is the accessible path a reader who needs it
 *   actually gets. That assertion is what stops the deviation becoming permanent neglect.
 *
 * Do not relax an AA pair to make a change pass. Move it here only with a reason, or fix the colour.
 */

const root = join(import.meta.dirname, '../../../..')
const css = readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8')

/** The page ground per scheme, which every translucent surface is resolved against. */
const PAGE = { light: '#ffffff', dark: '#000000' } as const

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
  ['--ribbon', '--background'],
  ['--sidebar-foreground', '--sidebar'],
  ['--sidebar-accent-foreground', '--sidebar-accent'],
  ['--sidebar-primary-foreground', '--sidebar-primary']
] as const

/**
 * The measured Apple values that do not reach AA, held to 3:1 and listed one by one so the exception cannot be
 * widened without editing this table.
 */
const IOS_FLOOR = [
  {
    foreground: '--muted-foreground',
    background: '--background',
    why:
      'iOS secondaryLabel, rgba(60, 60, 67, 0.6). Reaching AA needs alpha 0.75, which would shift every subtitle, ' +
      'caption and secondary label on every screen and fail the parity gate.'
  },
  {
    foreground: '--muted-foreground',
    background: '--card',
    why: 'As above, over the grouped-surface tint.'
  },
  {
    foreground: '--muted-foreground',
    background: '--muted',
    why: 'As above, over the secondary surface.'
  },
  {
    foreground: '--destructive',
    background: '--background',
    why:
      'iOS systemRed, #ff383c. Destructive text is never the only signal for an action: the word says so too, per ' +
      "DESIGN.md's copy rules."
  },
  {
    foreground: '--primary',
    background: '--card',
    why:
      'AltStore teal reaches 4.85 on the page and 4.34 on the grouped-surface tint, a 0.16 shortfall caused by the ' +
      'ground rather than the colour. Darkening the key colour to close it would take it off AltStore brand.'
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

describe('the desktop dark ground', () => {
  it('foreground and the key colour still reach AA against the 1000px background', () => {
    // §8.3's `@media (min-width: 1000px)` override makes dark mode #1f1f1f from 1000px rather than #000000. That is a
    // lighter ground, so it is the harder test for light-on-dark text, and it is easy to forget it exists.
    const tokens = tokensOf(css, 'dark')
    for (const token of ['--foreground', '--primary'] as const) {
      expect(contrast(tokenOf(tokens, token), '#1f1f1f', '#1f1f1f')).toBeGreaterThanOrEqual(4.5)
    }
  })
})
