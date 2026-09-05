import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { alphaOf, colourTokensOf, srgb, tokenOf, tokensOf } from './helpers/css'

/**
 * The tokens are the M8 measurements, stored in OKLCH (ADR 0033).
 *
 * Milestone 4's gate compares the React site against the Astro site at 0.5 % of rendered pixels, so what matters is
 * not how a colour is written but what it paints. This file holds every measured sRGB value and asserts the stylesheet
 * still paints it, which is what makes the OKLCH notation safe to rely on rather than hope for.
 *
 * The table below is the record of what was measured from `site/src/styles/global.css`. If a value here and the
 * stylesheet disagree, one of them is wrong and this test does not say which — read the Astro sheet.
 */

const root = join(import.meta.dirname, '../../../..')
const css = readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8')

/** Measured from the Astro stylesheet. Names are shadcn's, per §8.3; values are unchanged. */
const MEASURED = {
  light: {
    '--background': '#ffffff',
    '--foreground': '#000000',
    '--card': 'rgba(0, 0, 0, 0.05)',
    '--card-foreground': '#000000',
    '--popover': '#ffffff',
    '--popover-foreground': '#000000',
    '--primary': '#00787c',
    '--primary-foreground': '#ffffff',
    '--secondary': 'rgba(120, 120, 128, 0.2)',
    '--secondary-foreground': '#000000',
    '--muted': '#f2f2f7',
    '--muted-foreground': 'rgba(60, 60, 67, 0.75)',
    '--accent': 'rgba(120, 120, 128, 0.16)',
    '--accent-foreground': '#000000',
    '--destructive': '#ff383c',
    '--border': 'rgba(60, 60, 67, 0.29)',
    '--input': 'rgba(0, 0, 0, 0.15)',
    '--ring': '#00787c',
    '--sidebar': 'rgba(60, 60, 67, 0.03)',
    '--sidebar-foreground': '#000000',
    '--sidebar-primary': '#00787c',
    '--sidebar-primary-foreground': '#ffffff',
    '--sidebar-accent': 'rgba(31, 31, 31, 0.07)',
    '--sidebar-accent-foreground': '#000000',
    '--sidebar-border': 'rgba(0, 0, 0, 0.15)',
    '--sidebar-ring': '#00787c',
    // ADR 0040: the publisher-colour pair defaults to the key colour pair, so a page with no tint is AltShelf's own.
    '--tint': '#00787c',
    '--tint-foreground': '#ffffff'
  },
  dark: {
    '--background': '#000000',
    '--foreground': '#ffffff',
    '--card': '#1c1c1e',
    '--card-foreground': '#ffffff',
    '--popover': '#1c1c1e',
    '--popover-foreground': '#ffffff',
    '--primary': '#6fb49f',
    // Not a measured value: the dark key colour is a light sea green, so the pill inverts. White on it scores 2.41
    // and black 8.71; AltStore's own deep teal #025267 reaches only 3.62 and is therefore not used.
    '--primary-foreground': '#000000',
    '--secondary': 'rgba(120, 120, 128, 0.36)',
    '--secondary-foreground': '#ffffff',
    '--muted': '#2c2c2e',
    '--muted-foreground': 'rgba(235, 235, 245, 0.6)',
    '--accent': 'rgba(120, 120, 128, 0.32)',
    '--accent-foreground': '#ffffff',
    '--destructive': '#ff4245',
    '--border': 'rgba(84, 84, 88, 0.6)',
    '--input': 'rgba(255, 255, 255, 0.1)',
    '--ring': '#6fb49f',
    '--sidebar': 'rgba(235, 235, 245, 0.03)',
    '--sidebar-foreground': '#ffffff',
    '--sidebar-primary': '#6fb49f',
    '--sidebar-primary-foreground': '#000000', // inverts with --primary-foreground, for the same reason
    '--sidebar-accent': 'rgba(255, 255, 255, 0.08)',
    '--sidebar-accent-foreground': '#ffffff',
    '--sidebar-border': 'rgba(255, 255, 255, 0.1)',
    '--sidebar-ring': '#6fb49f',
    // The tint pair does not follow the inverted key pill in dark: a hero, a story card or a category tile without a
    // publisher colour is a large ground, and the App Store never paints one mint with black words. Deep teal under
    // white reaches 4.85, so the light pair is the dark pair too.
    '--tint': '#00787c',
    '--tint-foreground': '#ffffff'
  }
} as const

describe.each(['light', 'dark'] as const)('%s tokens paint the colour they were measured as', (scheme) => {
  const declared = tokensOf(css, scheme)

  for (const [token, measured] of Object.entries(MEASURED[scheme])) {
    it(token, () => {
      const value = tokenOf(declared, token)
      expect(srgb(value)).toEqual(srgb(measured))
      expect(alphaOf(value)).toBeCloseTo(alphaOf(measured), 4)
    })
  }
})

describe('the notation itself', () => {
  it('every colour token is written in oklch', () => {
    // Guards the round-trip above: a hex value added by hand would still pass the comparison while quietly
    // reintroducing the notation ADR 0033 replaced.
    const offenders = Object.entries(colourTokensOf(css, 'light'))
      .filter(([, value]) => !value.startsWith('oklch('))
      .map(([name]) => name)

    expect(offenders).toEqual([])
  })

  it('the dark block only redeclares tokens the light block already has', () => {
    const light = new Set(Object.keys(tokensOf(css, 'light')))
    const dark = Object.keys(tokensOf(css, 'dark')).filter((name) => !light.has(name))

    // A token declared only in `.dark` is invisible in light mode and reads as inherited or missing, which is the
    // failure mode §8.3's `:root` / `.dark` pairing exists to prevent.
    expect(dark).toEqual([])
  })
})
