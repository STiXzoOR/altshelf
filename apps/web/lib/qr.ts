import { encode } from 'uqr'
import { brandIconSvg } from '@altshelf/ui/brand/icon'

/**
 * An address as a QR code with AltShelf's mark in its middle, for the desktop's Get (redesign §7.1).
 *
 * For the server alone: `/api/qr` draws it, so no browser is sent an encoder.
 *
 * The mark hides under a tenth of the code. Level H gives back up to 30 % of one, so a camera still reads it when the
 * screen is dim or at an angle as well.
 */

/** The light margin a camera finds the code by, in modules, as wide as the standard asks for. */
const QUIET = 4

/** The mark's share of the whole drawing, and its white rim's. */
const MARK = 28 / 132
const RIM = 34 / 132

/** Enough for a mark of 28 pixels: each point more is sent with every code. */
const MARK_SAMPLES = 48

const round = (value: number): number => Number(value.toFixed(3))

export function qrSvg(text: string): string {
  const code = encode(text, { ecc: 'H', border: 0 })
  const side = code.size + 2 * QUIET
  const rimFrom = (side * (1 - RIM)) / 2
  const isUnderMark = (at: number): boolean => at + 1 > rimFrom && at < side - rimFrom

  // One run for each row's neighbours, so that no hairline shows between two modules.
  let modules = ''
  for (const [row, cells] of code.data.entries()) {
    const y = row + QUIET
    let from: number | undefined
    for (let column = 0; column <= cells.length; column += 1) {
      const x = column + QUIET
      const isDrawn = cells[column] === true && !(isUnderMark(x) && isUnderMark(y))
      if (isDrawn) {
        from ??= x
      } else if (from !== undefined) {
        modules += `M${from} ${y}h${x - from}v1H${from}z`
        from = undefined
      }
    }
  }

  const mark = side * MARK
  const corner = round((side - mark) / 2)
  const icon = brandIconSvg({
    appearance: 'default',
    shape: 'squircle',
    markScale: 0.76,
    samples: MARK_SAMPLES
  }).replace('<svg ', `<svg x="${corner}" y="${corner}" width="${round(mark)}" height="${round(mark)}" `)

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}">`,
    `<path fill="#fff" d="M0 0h${side}v${side}H0z"/>`,
    `<path data-part="code" d="${modules}" shape-rendering="crispEdges"/>`,
    icon,
    '</svg>'
  ].join('')
}
