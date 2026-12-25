import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * §8.2 pins one scrim across the four overlay components, so a dialog opened after a drawer never reads as a
 * different product. The four arrive from the registry with the same `bg-black/30` typed out four times, which is
 * the shape that drifts: one of them gets adjusted, the others do not, and the difference only shows when two
 * overlays are open in sequence.
 *
 * Only the scrim is shared. Motion is not: the drawer's backdrop follows the finger, which UI SDK writes to its opacity, and the sheet cross-fades
 * on a different curve, and flattening those into one class would trade a real affordance for a tidier constant.
 */

const ui = join(import.meta.dirname, '../../../../packages/ui/src')
const read = (path: string) => readFileSync(join(ui, path), 'utf8')
/** What a file does, without what its comments say. */
const codeOf = (path: string) => read(path).replaceAll(/\/\*[\s\S]*?\*\//g, '')

describe('one scrim', () => {
  for (const component of ['dialog', 'alert-dialog', 'drawer', 'sheet']) {
    it(`${component} uses OVERLAY_CLASSNAME`, () => {
      const source = read(`components/${component}.tsx`)

      expect(source).toContain('OVERLAY_CLASSNAME')
      expect(source).not.toMatch(/bg-black\/\d+/)
    })
  }

  it('the constant is declared once', () => {
    expect(read('lib/overlay.ts')).toMatch(/export const OVERLAY_CLASSNAME/)
  })

  it('the constant carries the scrim itself, not only its position', () => {
    const overlay = codeOf('lib/overlay.ts')

    expect(overlay).toMatch(/OVERLAY_CLASSNAME = 'fixed inset-0 z-50 bg-scrim /)
    expect(overlay).not.toMatch(/(bg-black|rgb\()/)
  })

  it('the drawer leaves its opacity to the swipe that drives it', () => {
    const overlay = /function DrawerOverlay\([\s\S]*?\n}\n/.exec(read('components/drawer.tsx'))?.[0]

    expect(overlay).toContain('DrawerBackdrop')
    expect(overlay).not.toMatch(/opacity-|transition|animate-/)
  })

  it('an overlay opened inside another adds no second scrim', () => {
    expect(read('lib/overlay.ts')).toContain('data-nested:hidden')
  })

  it('dims the page and never blurs it: the glass frosts for itself, and a phone need not blur a whole page', () => {
    for (const path of ['lib/overlay.ts', 'lib/sheet.ts', 'styles/globals.css']) {
      expect(codeOf(path), path).not.toMatch(/backdrop-blur|::backdrop/)
    }
  })

  it('a popover that is a sheet, which has no backdrop part, dims the page as much', () => {
    expect(read('components/responsive-popover-content.tsx')).toContain('SHEET_SCRIM_CLASSNAME')
    expect(read('lib/overlay.ts')).toContain('[--sheet-backdrop:var(--scrim)]')
  })
})
