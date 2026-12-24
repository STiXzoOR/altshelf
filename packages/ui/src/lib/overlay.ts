/**
 * The one scrim, behind every overlay in the product.
 *
 * §8.2 requires it: a dialog opened after a drawer must not read as a different product, and the registry ships
 * `bg-black/30` typed out separately in `dialog`, `alert-dialog`, `drawer` and `sheet`. Four copies of a value is
 * the shape that drifts — one gets adjusted and the other three do not, and the difference only shows when two
 * overlays are open in sequence, which is exactly when nobody is looking.
 *
 * What is shared is the scrim: where it sits, what colour it is, and that it blurs what is behind it when the
 * browser can. What is not shared is motion. The drawer's backdrop lightens as the sheet is dragged down, which UI SDK
 * writes to its opacity, and the sheet cross-fades on its own curve; each keeps its own, appended after this.
 *
 * An overlay opened from inside another draws no second scrim over the first.
 */
export const OVERLAY_CLASSNAME =
  'fixed inset-0 z-50 bg-black/30 supports-backdrop-filter:backdrop-blur-sm data-nested:hidden'

/**
 * The same scrim for a popover that presents as a sheet. UI SDK gives it no backdrop part and dims the browser's own
 * `::backdrop` with this. `globals.css` blurs it, because that pseudo-element is on an element no class reaches.
 */
export const SHEET_SCRIM_CLASSNAME = '[--sheet-backdrop:rgb(0_0_0/0.3)]'

/**
 * How a surface of glass comes and goes: it grows, and never fades. An opacity on it, or on anything around it, puts the
 * frost out for as long as it runs (`globals.css`). It is a transition and not `animate-in`, whose keyframes write an
 * opacity and a filter whether they are asked to or not.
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
