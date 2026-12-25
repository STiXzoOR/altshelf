/**
 * The one scrim, behind every overlay in the product.
 *
 * §8.2 requires it: a dialog opened after a drawer must not read as a different product, and the registry ships
 * `bg-black/30` typed out separately in `dialog`, `alert-dialog`, `drawer` and `sheet`. Four copies of a value is
 * the shape that drifts — one gets adjusted and the other three do not, and the difference only shows when two
 * overlays are open in sequence, which is exactly when nobody is looking.
 *
 * What is shared is the scrim: where it sits and what colour it is, the `--scrim` token. It dims the page and does not
 * blur it, because the glass over it frosts for itself. What is not shared is motion. The drawer's backdrop lightens as the sheet is dragged down, which UI SDK
 * writes to its opacity, and the sheet cross-fades on its own curve; each keeps its own, appended after this.
 *
 * An overlay opened from inside another draws no second scrim over the first.
 */
export const OVERLAY_CLASSNAME = 'fixed inset-0 z-50 bg-scrim data-nested:hidden'

/**
 * The same scrim for a popover that presents as a sheet. UI SDK gives it no backdrop part and dims the browser's own
 * `::backdrop` with this, which it reads once as the sheet opens.
 *
 * None while a sheet or a dialog under it has its own scrim up, or the page is dimmed twice. A dialog, because an open one
 * keeps its shell in a window that becomes as narrow as a phone. The popover may be drawn at the page's root, outside the
 * tree of the one under it, so only the page itself can tell. `data-open` and not mere presence: over a sheet that is
 * leaving, this scrim is the one that stays. `transparent` and not empty, for which UI SDK has a black of its own.
 */
export const SHEET_SCRIM_CLASSNAME =
  '[--sheet-backdrop:var(--scrim)] in-[body:has(:is([data-slot=drawer-overlay],[data-slot=dialog-overlay])[data-open])]:[--sheet-backdrop:transparent]'

/**
 * How a surface of glass comes and goes: it grows, and never fades. An opacity on it, or on anything around it, puts the
 * frost out for as long as it runs. A phone's product bar alone fades, for Safari's sake (`globals.css`). It is a
 * transition and not `animate-in`, whose keyframes write an opacity and a filter whether they are asked to or not.
 */
export const OVERLAY_ZOOM_CLASSNAME =
  'transition-[scale] duration-100 data-ending-style:scale-95 data-starting-style:scale-95 motion-reduce:transition-none'

/** What fades instead: everything on the glass, in one wrapper, which takes its gap from the surface around it. */
export const OVERLAY_BODY_CLASSNAME =
  'transition-opacity duration-100 in-data-ending-style:opacity-0 in-data-starting-style:opacity-0'

/**
 * A dialog with another open over it: gone from view, because it may be the larger of the two and both stand in the middle
 * of the screen. The scrim under it still dims the page. It is clipped and not `invisible`, which would refuse the focus
 * that comes back to it as the other closes.
 */
export const OVERLAY_UNDER_CLASSNAME = 'data-nested-open:[clip-path:inset(50%)]'
