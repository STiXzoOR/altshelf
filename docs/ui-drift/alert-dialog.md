# alert-dialog

**Diverges:** two changes.

1. The backdrop's position, stacking, scrim colour and blur come from `OVERLAY_CLASSNAME` in `lib/overlay.ts` rather
   than being typed inline. §8.2 requires one scrim across the four overlay components, so that a dialog opened after a
   drawer does not read as a different product; the registry types `bg-black/30` out four times, which is the shape that
   drifts. A conventions test pins it. Only the scrim is shared — this component keeps its own `isolate`, `duration-100`
   and enter/exit animation classes, appended after the constant.

2. `AlertDialogContent` accepts an `overlayProps` object and forwards it to the backdrop.

**Why (2):** `responsive-alert-dialog` has to force its own backdrop when nothing above it is open. Base UI suppresses a
nested popup's backdrop structurally, which is right for a genuine nesting and wrong during a swap, where the outgoing
shell is still open for the length of its exit animation and the incoming one would appear undimmed. Without a way
through `AlertDialogContent`, the alternative was to rebuild the whole content from the primitives, which is far more
drift for the same result.

**Revert when:** the registry adopts a shared backdrop, or exposes the backdrop for configuration itself.
