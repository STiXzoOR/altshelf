# drawer

**Diverges:** the backdrop's position, stacking, scrim colour and blur come from `OVERLAY_CLASSNAME` in `lib/overlay.ts`
rather than being typed inline.

**Why:** §8.2 requires one scrim across `dialog`, `alert-dialog`, `drawer` and `sheet`, so that a dialog opened after a
drawer does not read as a different product. The registry types `bg-black/30` out four times, which is the shape that
drifts: one copy gets adjusted, the other three do not, and the difference only shows when two overlays appear in
sequence. A conventions test pins it.

Only the scrim is shared. This component keeps its swipe-tracked opacity — `--drawer-swipe-progress`, the snap-point
floor and the 450 ms curve — appended after the constant, because flattening motion into the constant would trade a real
affordance for a tidier value.

`DrawerContent` also accepts an `overlayProps` object and forwards it to the backdrop, for the same reason `dialog`
does: `responsive-dialog` and `responsive-alert-dialog` force their own backdrop when nothing above them is open, so a
swap flow does not open undimmed.

**Revert when:** the registry adopts a shared backdrop of its own, or exposes the backdrop for configuration. Until then
this is a deliberate divergence, not a missed upgrade.
