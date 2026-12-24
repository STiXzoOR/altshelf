import { encode } from 'uqr'
import { describe, expect, it } from 'vitest'
import { qrSvg } from '@/lib/qr'

const ADDRESS = 'https://altshelf.app/apps/com.rileytestut.Delta'

describe('a QR code', () => {
  it('is one drawing of its modules with the four light modules round them that the standard asks for, the same each time', () => {
    const svg = qrSvg(ADDRESS)
    const code = encode(ADDRESS, { ecc: 'H', border: 0 })
    const side = code.size + 8

    expect(svg).toMatch(/^<svg /)
    expect(svg).toContain(`viewBox="0 0 ${side} ${side}"`)
    // A code on its own ground reads in both schemes, whatever is behind it.
    expect(svg).toContain(`<path fill="#fff" d="M0 0h${side}v${side}H0z"/>`)
    expect(qrSvg(ADDRESS)).toBe(svg)
  })

  it('draws every dark module and no light one, but for those under the mark', () => {
    const code = encode(ADDRESS, { ecc: 'H', border: 0 })
    const drawn = new Set<string>()
    const path = /<path data-part="code" d="([^"]*)"/.exec(qrSvg(ADDRESS))?.[1] ?? ''
    for (const run of path.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
      for (let step = 0; step < Number(run[3]); step += 1) {
        drawn.add(`${Number(run[1]) + step - 4},${Number(run[2]) - 4}`)
      }
    }
    const wrong: string[] = []
    let covered = 0
    for (const [y, row] of code.data.entries()) {
      for (const [x, isDark] of row.entries()) {
        if (isDark && !drawn.has(`${x},${y}`)) {
          covered += 1
        }
        if (!isDark && drawn.has(`${x},${y}`)) {
          wrong.push(`${x},${y}`)
        }
      }
    }

    expect(wrong).toEqual([])
    // Level H gives back 30 % of a code. The mark takes less than a third of that.
    expect(covered / code.size ** 2).toBeLessThan(0.1)
    expect(covered).toBeGreaterThan(0)
  })

  it('says nothing in the drawing that the address could end', () => {
    expect(qrSvg('https://altshelf.app/apps/"><script>')).not.toContain('<script>')
  })
})
