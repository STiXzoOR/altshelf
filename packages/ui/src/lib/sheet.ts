/**
 * The phone sheet's own look, for the two components that draw one.
 *
 * `Drawer` is UI SDK's drawer and `ResponsiveDialog` is its dialog presented as a sheet, and a reader must not be able
 * to tell. UI SDK places either in a full-screen viewport and drives its `translate` and its backdrop's opacity
 * itself, so there is no transition here, no position, and no `translate`: a class that set one would fight it.
 */

/** The surface. It reads `data-side`, which the drawer writes and a dialog is given. */
export const SHEET_CLASSNAME = [
  'group/drawer-popup relative mx-(--drawer-inset) flex min-h-0 w-auto flex-col rounded-2xl border border-popover bg-popover text-sm text-popover-foreground shadow-xl outline-none select-none [--drawer-inset:0px] dark:border-border',
  // A bottom sheet runs to the screen's foot, square there, as iOS draws it.
  'data-[side=bottom]:rounded-b-none',
  // What stands at its foot pads itself by 16 at least; this is what the home indicator needs over that.
  'data-[side=bottom]:pb-[max(0px,calc(env(safe-area-inset-bottom)-var(--spacing)*4))]',
  'data-[side=bottom]:max-h-(--drawer-content-max-height) data-[side=top]:max-h-(--drawer-content-max-height) [--drawer-content-max-height:calc(100dvh-var(--spacing)*24)]',
  'data-[side=left]:w-3/4 data-[side=left]:flex-row data-[side=left]:sm:w-96 data-[side=right]:w-3/4 data-[side=right]:flex-row data-[side=right]:sm:w-96',
  // A sheet with another open above it steps back: a twentieth smaller for each, and four steps higher.
  'origin-top transform-[translateY(calc(var(--drawer-stack,0)*var(--spacing)*-4))_scale(calc(1-var(--drawer-stack,0)*0.05))] data-nested-open:overflow-hidden data-nested-open:brightness-95'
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

/** The mark at its top that says a finger can move it. */
export const SHEET_GRABBER_CLASSNAME = 'absolute inset-x-0 top-2 mx-auto h-1.25 w-9 rounded-full bg-accent'

export const SHEET_TITLE_CLASSNAME = 'text-base font-medium text-foreground'

export const SHEET_DESCRIPTION_CLASSNAME = 'text-sm text-balance text-muted-foreground'

export const SHEET_HEADER_CLASSNAME =
  'flex shrink-0 flex-col gap-0.5 p-4 pb-0 group-data-[side=bottom]/drawer-popup:text-center group-data-[side=top]/drawer-popup:text-center md:gap-1.5 md:text-start'

export const SHEET_FOOTER_CLASSNAME = 'mt-auto flex shrink-0 flex-col gap-2 p-4 pt-0'
