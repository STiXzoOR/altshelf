import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * §8.2 pins one scrim across the four overlay components, so a dialog opened after a drawer never reads as a
 * different product. The four arrive from the registry with the same `bg-black/30` typed out four times, which is
 * the shape that drifts: one of them gets adjusted, the others do not, and the difference only shows when two
 * overlays are open in sequence.
 *
 * Only the scrim is shared. Motion is not: the drawer's backdrop tracks swipe progress and the sheet cross-fades
 * on a different curve, and flattening those into one class would trade a real affordance for a tidier constant.
 */

const ui = join(import.meta.dirname, '../../../../packages/ui/src')
const read = (path: string) => readFileSync(join(ui, path), 'utf8')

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
    const overlay = read('lib/overlay.ts')

    expect(overlay).toContain('bg-black/30')
    expect(overlay).toContain('supports-backdrop-filter:backdrop-blur-sm')
  })

  it('the drawer keeps its swipe-tracked opacity', () => {
    expect(read('components/drawer.tsx')).toContain('--drawer-swipe-progress')
  })
})
