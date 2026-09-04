import { converter, formatHex, parse } from 'culori'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { KEY_COLOUR } from '@/modules/hub/og-card'

/**
 * The Open Graph card's key colour is a copy of `--primary`, and this is what stops it becoming a second opinion.
 *
 * `packages/ui/src/styles/globals.css` is the only definition of a design token. Takumi renders outside a browser
 * and cannot read a stylesheet, so the card holds a hex copy; a token change that did not reach it would ship
 * every shared link in last season's colour, which nobody would notice for months.
 */
const stylesheet = readFileSync(join(import.meta.dirname, '../../../../packages/ui/src/styles/globals.css'), 'utf8')

describe('the Open Graph key colour', () => {
  it('is the light scheme’s --primary, in hex', () => {
    const declared = /--primary:\s*(oklch\([^)]*\))/.exec(stylesheet)?.[1]
    expect(declared, 'no --primary in the stylesheet').toBeDefined()

    const rgb = converter('rgb')(parse(declared ?? ''))
    expect(formatHex(rgb)).toBe(KEY_COLOUR)
  })
})
