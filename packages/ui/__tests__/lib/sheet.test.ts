import { expect, it } from 'vitest'
import { SHEET_SCRIM_CLASSNAME } from '@altshelf/ui/lib/overlay'
import { SHEET_BODY_CLASSNAME, SHEET_CLASSNAME } from '@altshelf/ui/lib/sheet'

it('lets a pull on its content reach the scroller around it, which is what closes a sheet on a touch screen', () => {
  for (const classes of [SHEET_CLASSNAME, SHEET_BODY_CLASSNAME]) {
    expect(classes).not.toMatch(/overscroll-|touch-/)
  }
})

it('a sheet is as wide as the screen in a window that has outgrown a phone, whatever width its dialog asks for', () => {
  // An attribute outranks the `sm:max-w-*` of the caller, and holds where `phone:` no longer does.
  expect(SHEET_CLASSNAME.split(' ')).toContain('data-[side=bottom]:max-w-none')
})

it('a popover as a sheet brings the scrim, and none while a sheet or a dialog under it has its own up', () => {
  const [scrim, underAnother] = SHEET_SCRIM_CLASSNAME.split(' ')

  expect(scrim).toBe('[--sheet-backdrop:var(--scrim)]')
  // Up, and not merely there: over a sheet that is leaving it is the only one. Not empty, for which UI SDK has a black.
  expect(underAnother).toBe(
    'in-[body:has(:is([data-slot=drawer-overlay],[data-slot=dialog-overlay])[data-open])]:[--sheet-backdrop:transparent]'
  )
})
