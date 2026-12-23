/**
 * The brand's own colours (spec §8), and not theme tokens: they paint the icon, and the mark in its `icon` tone, and
 * nothing else on the site reads them.
 *
 * Each is written in OKLCH, where it was chosen, and in hex, which is all a rasteriser reads. `palette.test.ts` keeps
 * the two equal.
 */

export interface BrandColour {
  oklch: string
  hex: string
}

/** What `icon.ts` calls an appearance, in the four parts an icon is painted from. */
interface AppearanceColours {
  groundTop: BrandColour
  groundBottom: BrandColour
  frame: BrandColour
  tiles: BrandColour
}

export const BRAND_PALETTE: Record<'default' | 'light' | 'dark' | 'tinted', AppearanceColours> = {
  // Ink rather than teal: on AltStore's teal the icon would read as one of AltStore's own.
  default: {
    groundTop: { oklch: 'oklch(0.34 0.045 208)', hex: '#173e44' },
    groundBottom: { oklch: 'oklch(0.17 0.03 222)', hex: '#011219' },
    frame: { oklch: 'oklch(0.93 0.075 168)', hex: '#b7f9de' },
    tiles: { oklch: 'oklch(0.85 0.095 171)', hex: '#8ae2c5' }
  },
  light: {
    groundTop: { oklch: 'oklch(1 0 0)', hex: '#ffffff' },
    groundBottom: { oklch: 'oklch(0.95 0.01 190)', hex: '#e7f1f0' },
    frame: { oklch: 'oklch(0.5 0.0888 198.88)', hex: '#007276' },
    tiles: { oklch: 'oklch(0.56 0.09 196)', hex: '#188586' }
  },
  dark: {
    groundTop: { oklch: 'oklch(0 0 0)', hex: '#000000' },
    groundBottom: { oklch: 'oklch(0 0 0)', hex: '#000000' },
    frame: { oklch: 'oklch(0.88 0.1 170)', hex: '#91edcd' },
    tiles: { oklch: 'oklch(0.8 0.11 172)', hex: '#6ad5b6' }
  },
  tinted: {
    groundTop: { oklch: 'oklch(0.3 0 0)', hex: '#2e2e2e' },
    groundBottom: { oklch: 'oklch(0.16 0 0)', hex: '#0d0d0d' },
    frame: { oklch: 'oklch(0.92 0 0)', hex: '#e4e4e4' },
    tiles: { oklch: 'oklch(0.82 0 0)', hex: '#c4c4c4' }
  }
}
