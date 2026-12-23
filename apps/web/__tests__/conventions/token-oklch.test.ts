import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { alphaOf, colourTokensOf, srgb, tokenOf, tokensInMedia, tokensOf } from './helpers/css'

/**
 * The tokens are the App Store's measurements, stored in OKLCH (ADR 0033, ADR 0042).
 *
 * What matters is not how a colour is written but what it paints. This file holds every measured sRGB value and
 * asserts the stylesheet still paints it, which is what makes the OKLCH notation safe to rely on rather than hope for.
 *
 * The table below is the record of what was read from `apps.apple.com`'s stylesheet on 2026-09-05 (spec §20.2). If a
 * value here and the stylesheet disagree, one of them is wrong and this test does not say which — read §20.2.
 */

const root = join(import.meta.dirname, '../../../..')
const css = readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8')

/**
 * Measured from `apps.apple.com`'s `:root` and its `prefers-color-scheme: dark` block on 2026-09-05 (spec §20.2),
 * under shadcn's names. The two exceptions are AltStore's: the key colour (ADR 0031, one step darker in L than the
 * site's own so its pill reaches AA on the App Store's page ground) and the publisher pair (ADR 0040).
 */
const MEASURED = {
  light: {
    '--background': '#f5f5f7', // --pageBg
    '--foreground': 'rgba(0, 0, 0, 0.88)', // --systemPrimary
    '--card': '#ffffff', // the chart card, the chip, the search field
    '--card-foreground': 'rgba(0, 0, 0, 0.88)',
    '--popover': '#ffffff',
    '--popover-foreground': 'rgba(0, 0, 0, 0.88)',
    '--primary': '#007276', // AltStore teal at L 0.50: 4.84 on its 6 % pill over the page, 5.72 under white
    '--primary-foreground': '#ffffff',
    '--secondary': 'rgba(0, 0, 0, 0.1)', // --systemQuaternary
    '--secondary-foreground': 'rgba(0, 0, 0, 0.88)',
    '--muted': 'rgba(0, 0, 0, 0.05)', // --systemQuinary, --shelfBG
    '--muted-foreground': 'rgba(0, 0, 0, 0.56)', // --systemSecondary
    '--accent': 'rgba(0, 0, 0, 0.05)', // the paddle under the pointer
    '--accent-foreground': 'rgba(0, 0, 0, 0.88)',
    '--destructive': '#ff3b30', // --systemRed
    '--border': 'rgba(0, 0, 0, 0.15)', // --labelDivider
    '--input': 'rgba(0, 0, 0, 0.15)', // --searchBarBorderColor
    '--ring': '#007276',
    '--sidebar': 'rgba(60, 60, 67, 0.03)', // --navSidebarBG
    '--sidebar-foreground': 'rgba(0, 0, 0, 0.88)',
    '--sidebar-primary': '#007276',
    '--sidebar-primary-foreground': '#ffffff',
    '--sidebar-accent': 'rgba(31, 31, 31, 0.07)', // --navSidebarSelectedState, light theme
    '--sidebar-accent-foreground': 'rgba(0, 0, 0, 0.88)',
    '--sidebar-border': 'rgba(0, 0, 0, 0.15)', // --labelDivider
    '--sidebar-ring': '#007276',
    '--footer': '#f2f2f2', // --footerBg
    '--ribbon-foreground': '#48484a', // --systemGray3-onDark: the figures in the product page's ribbon
    // ADR 0040: the publisher-colour pair defaults to the key colour pair, so a page with no tint is AltShelf's own.
    '--tint': '#007276',
    '--tint-foreground': '#ffffff'
  },
  dark: {
    '--background': '#151515', // --pageBg
    '--foreground': 'rgba(255, 255, 255, 0.92)', // --systemPrimary
    '--card': 'rgba(255, 255, 255, 0.1)', // the chart card on #151515
    '--card-foreground': 'rgba(255, 255, 255, 0.92)',
    '--popover': '#2b2b2b', // --opaqueShelfBG
    '--popover-foreground': 'rgba(255, 255, 255, 0.92)',
    '--primary': '#6fb49f', // AltStore GradientTop
    // Not a measured value: the dark key colour is a light sea green, so the pill inverts. White on it scores 2.41
    // and black 8.71; AltStore's own deep teal #025267 reaches only 3.62 and is therefore not used.
    '--primary-foreground': '#000000',
    '--secondary': 'rgba(255, 255, 255, 0.1)', // --systemQuaternary
    '--secondary-foreground': 'rgba(255, 255, 255, 0.92)',
    '--muted': 'rgba(255, 255, 255, 0.05)', // --systemQuinary, --shelfBG
    '--muted-foreground': 'rgba(255, 255, 255, 0.64)', // --systemSecondary
    '--accent': 'rgba(255, 255, 255, 0.05)',
    '--accent-foreground': 'rgba(255, 255, 255, 0.92)',
    '--destructive': '#ff453a', // --systemRed, dark
    '--border': 'rgba(255, 255, 255, 0.1)', // --labelDivider
    '--input': 'rgba(255, 255, 255, 0.15)', // --searchBarBorderColor
    '--ring': '#6fb49f',
    '--sidebar': 'rgba(235, 235, 245, 0.03)', // --navSidebarBG
    '--sidebar-foreground': 'rgba(255, 255, 255, 0.92)',
    '--sidebar-primary': '#6fb49f',
    '--sidebar-primary-foreground': '#000000', // inverts with --primary-foreground, for the same reason
    '--sidebar-accent': 'rgba(255, 255, 255, 0.08)', // --navSidebarSelectedState, dark theme
    '--sidebar-accent-foreground': 'rgba(255, 255, 255, 0.92)',
    '--sidebar-border': 'rgba(255, 255, 255, 0.1)',
    '--sidebar-ring': '#6fb49f',
    '--footer': '#323232', // --footerBg
    '--ribbon-foreground': '#c7c7cc', // --systemGray3-onLight: the same figures, in dark
    // The tint pair does not follow the inverted key pill in dark: a hero, a story card or a category tile without a
    // publisher colour is a large ground, and the App Store never paints one mint with black words. Deep teal under
    // white reaches 5.72, so the light pair is the dark pair too.
    '--tint': '#007276',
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

describe('the dark page under the iPhone and iPad chromes', () => {
  it('--background is the iOS App Store’s black, and nothing else changes', () => {
    const ground = tokensInMedia(css, 'not ((width >= 1000px) and (hover: hover) and (pointer: fine))', 'dark')

    expect(Object.keys(ground)).toEqual(['--background'])
    expect(tokenOf(ground, '--background')).toMatch(/^oklch\(/)
    expect(srgb(tokenOf(ground, '--background'))).toEqual(srgb('#000000'))
  })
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
