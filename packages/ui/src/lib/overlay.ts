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
