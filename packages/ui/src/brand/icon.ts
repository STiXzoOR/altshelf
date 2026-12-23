import { markPaths, type MarkVariant } from '@altshelf/ui/brand/mark'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'

export type IconAppearance = keyof typeof BRAND_PALETTE

interface BrandIconOptions {
  appearance: IconAppearance
  /** `square` for a platform that cuts the corners itself: iOS, and Android's maskable icons. */
  shape: 'squircle' | 'square'
  variant?: MarkVariant
  /** The share of the icon that the mark's 100-unit box takes. */
  markScale?: number
  samples?: number
}

const SIDE = 1024

/** 22.37 % of the side, the corner of an iOS icon. */
const CORNER = 229

/** The canvas's: 738 of 1024. */
const DEFAULT_MARK_SCALE = 0.72

/** Enough that the outline still curves at 1024 px. */
const DEFAULT_SAMPLES = 256

/** The ground leans a little off vertical, as a CSS gradient angle: 180 is straight down. */
const GROUND_ANGLE = 165

const round = (value: number): number => Number(value.toFixed(4))

/** Where a CSS `linear-gradient` of this angle starts and ends on the square, which SVG has to be told. */
function groundLine(): string {
  const angle = (GROUND_ANGLE * Math.PI) / 180
  const across = Math.sin(angle)
  const down = -Math.cos(angle)
  const reach = (SIDE * (Math.abs(across) + Math.abs(down))) / 2
  const middle = SIDE / 2
  return [
    `x1="${round(middle - across * reach)}"`,
    `y1="${round(middle - down * reach)}"`,
    `x2="${round(middle + across * reach)}"`,
    `y2="${round(middle + down * reach)}"`
  ].join(' ')
}

/**
 * The icon as a complete SVG document: the one source of the favicon, the touch icon, the install icons and the share
 * card's mark (spec §8). Its colours are hex, because the rasterisers that draw it do not read OKLCH.
 */
export function brandIconSvg(options: BrandIconOptions): string {
  const colours = BRAND_PALETTE[options.appearance]
  const scale = options.markScale ?? DEFAULT_MARK_SCALE
  const paths = markPaths(options.variant ?? 'full', { samples: options.samples ?? DEFAULT_SAMPLES })
  const inset = round((SIDE * (1 - scale)) / 2)
  const corner = options.shape === 'squircle' ? ` rx="${CORNER}"` : ''

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIDE} ${SIDE}">`,
    `<linearGradient id="ground" gradientUnits="userSpaceOnUse" ${groundLine()}>`,
    `<stop stop-color="${colours.groundTop.hex}"/><stop offset="1" stop-color="${colours.groundBottom.hex}"/>`,
    '</linearGradient>',
    `<rect width="${SIDE}" height="${SIDE}"${corner} fill="url(#ground)"/>`,
    `<g transform="translate(${inset} ${inset}) scale(${round((SIDE * scale) / 100)})">`,
    `<path fill="${colours.frame.hex}" fill-rule="evenodd" d="${paths.frame}"/>`,
    `<path fill="${colours.tiles.hex}" d="${paths.tiles}"/>`,
    '</g></svg>'
  ].join('')
}
