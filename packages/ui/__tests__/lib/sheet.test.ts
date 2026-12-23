import { expect, it } from 'vitest'
import { SHEET_BODY_CLASSNAME, SHEET_CLASSNAME } from '@altshelf/ui/lib/sheet'

it('lets a pull on its content reach the scroller around it, which is what closes a sheet on a touch screen', () => {
  for (const classes of [SHEET_CLASSNAME, SHEET_BODY_CLASSNAME]) {
    expect(classes).not.toMatch(/overscroll-|touch-/)
  }
})
