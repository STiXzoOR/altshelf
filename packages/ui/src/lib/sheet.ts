/**
 * The phone sheet's own look, for the two components that draw one.
 *
 * `Drawer` is UI SDK's drawer and `ResponsiveDialog` is its dialog presented as a sheet, and a reader must not be able
 * to tell. UI SDK places either in a full-screen viewport and drives its `translate` and its backdrop's opacity
 * itself, so there is no transition here, no position, and no `translate`: a class that set one would fight it. It fades
 * nothing, because the surface is glass and comes in whole.
 */

/** The surface. It reads `data-side`, which the drawer writes and a dialog is given. */
export const SHEET_CLASSNAME = [
  'group/drawer-popup relative mx-(--drawer-inset) flex min-h-0 w-auto flex-col rounded-5xl text-sm text-popover-foreground outline-none select-none material-glass-thick [--drawer-inset:--spacing(2)]',
  // It stands 8 over the screen's foot, and what is at its own foot pads itself by 16 at least; this is what the home
  // indicator needs over both.
  'data-[side=bottom]:pb-[max(0px,calc(env(safe-area-inset-bottom)-var(--spacing)*6))]',
  'data-[side=bottom]:max-h-(--drawer-content-max-height) data-[side=top]:max-h-(--drawer-content-max-height) [--drawer-content-max-height:calc(100dvh-var(--spacing)*24)]',
  'data-[side=left]:w-3/4 data-[side=left]:flex-row data-[side=left]:sm:w-96 data-[side=right]:w-3/4 data-[side=right]:flex-row data-[side=right]:sm:w-96',
  // As wide as the screen, whatever width the dialog it is elsewhere asks for. By its side and not by the device: a sheet
  // that is open stays one in a window that has outgrown a phone.
  'phone:w-auto data-[side=bottom]:max-w-none',
  // The 8 under it. UI SDK leaves a bottom margin out of the resting place, so it is a `transform`, and it grows with the
  // sheet's own progress, or the last of a sheet that has left would still be on the screen.
  '[--drawer-lift:0px] data-[side=bottom]:[--drawer-lift:calc(var(--drawer-inset)*-1)]',
  // What the on-screen keyboard leaves to see. While a reader has zoomed in there is no such limit: UI SDK does not lift
  // the sheet over the keys then, and a short one would be at the foot of the page, where a finger cannot bring it. The
  // part on screen is narrower than the page only in a zoom. Under 160 the head makes way for the field.
  'in-data-keyboard:[--drawer-room:calc(var(--visual-viewport-height)+max(0px,100vw-var(--visual-viewport-width)-1px)*99)] in-data-keyboard:[--drawer-head:max(0px,calc((var(--drawer-room)-var(--spacing)*40)*99))]',
  // With the keyboard up it fits in what is left to see, with its 8 over it: `dvh` does not know of a keyboard,
  // so the height is what UI SDK measures and writes on the viewport around the sheet. Safari floats its own bars between
  // that and the keys, and the sheet goes on under them with nothing in that part. The 120 is as far as UI SDK's viewport
  // goes under the screen, its private `toolbarBleed`. It does not grow with the progress, or a pull would lag the finger.
  'in-data-keyboard:data-[side=bottom]:max-h-[calc(min(var(--drawer-content-max-height),var(--drawer-room)-var(--drawer-inset))+var(--drawer-under))] in-data-keyboard:data-[side=bottom]:pb-(--drawer-under) in-data-keyboard:data-[side=bottom]:[--drawer-lift:0px] [--drawer-under:0px] in-data-keyboard:data-[side=bottom]:[--drawer-under:--spacing(30)]',
  // A sheet with another open above it steps back: a twentieth smaller for each, and four steps higher. A layer over it
  // dims it, because a filter would put its glass out. The layer follows UI SDK's own count of what stands above, which
  // counts a popover too: `data-nested-open` is for a dialog alone. The count is not inherited, and Safari leaves the
  // opacity at 0 where a layer is told to inherit it, so it is handed on in a variable that is.
  'origin-top transform-[translateY(calc(var(--drawer-progress,1)*var(--drawer-lift)-var(--drawer-stack,0)*var(--spacing)*4+var(--drawer-under)))_scale(calc(1-var(--drawer-stack,0)*0.05))] data-nested-open:overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-black/15 [--sheet-dim:min(1,var(--drawer-stack,0))] after:opacity-(--sheet-dim)'
].join(' ')

/**
 * What clips inside the surface.
 *
 * No `overscroll-contain`, which the registry has here. On a touch screen UI SDK moves a sheet by scrolling the
 * viewport around it, so a pull has to chain out of the content. It lifts the rule from what scrolls inside a sheet, as
 * `ResponsiveDialogBody` does, but not from a box that only clips, and Chrome obeys it there since 144: the pull would
 * stop at this box and the sheet would not close. UI SDK keeps the scroll from the page itself.
 *
 * It keeps its contents under another sheet, where the registry's fade: that one may be the shorter, and this would then
 * stand above it as an empty pane. Its step back and its dimming say which of the two is on top.
 */
export const SHEET_BODY_CLASSNAME = 'flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit] select-text'

/** The mark at its top that says a finger can move it. It goes with the head when a keyboard leaves no room for it. */
export const SHEET_GRABBER_CLASSNAME =
  'absolute inset-x-0 top-2 mx-auto h-1.25 w-9 rounded-full bg-accent in-data-keyboard:max-h-(--drawer-head)'

export const SHEET_TITLE_CLASSNAME = 'text-base font-medium text-foreground'

export const SHEET_DESCRIPTION_CLASSNAME = 'text-sm text-balance text-muted-foreground'

export const SHEET_HEADER_CLASSNAME =
  'flex shrink-0 flex-col gap-0.5 p-4 pb-0 group-data-[side=bottom]/drawer-popup:text-center group-data-[side=top]/drawer-popup:text-center md:gap-1.5 md:text-start'

/** With so little room over the keyboard that a field would not fit under it, a form's head is gone, to the eye alone. */
export const SHEET_HEAD_GIVES_WAY_CLASSNAME =
  'in-data-keyboard:max-h-(--drawer-head) in-data-keyboard:overflow-hidden in-data-keyboard:pt-[min(var(--spacing)*4,var(--drawer-head))]'

/** The body of a form in a sheet leaves the Close its corner once the head has gone. */
export const SHEET_BODY_GIVES_WAY_CLASSNAME =
  'in-data-keyboard:pe-[max(var(--spacing)*4,calc(var(--spacing)*14-var(--drawer-head)))]'

export const SHEET_FOOTER_CLASSNAME = 'mt-auto flex shrink-0 flex-col gap-2 p-4 pt-0'
