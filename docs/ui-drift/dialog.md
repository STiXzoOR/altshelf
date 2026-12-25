# dialog

**Diverges:** the backdrop's position, stacking and scrim colour come from `OVERLAY_CLASSNAME` in `lib/overlay.ts`
rather than being typed inline.

The parts are UI SDK's `Dialog` (ADR 0049), named as the registry names them through `slotted` in `lib/slot.ts`. There
is no `DialogPortal`: UI SDK puts a dialog in the browser's top layer, and `Dialog` renders it into the body
(`hooks/use-body.ts`), so it is never inside the tree of what opened it.

**Why:** §8.2 requires one scrim across `dialog`, `alert-dialog`, `drawer` and `sheet`, so that a dialog opened after a
drawer does not read as a different product. The registry types `bg-black/30` out four times, which is the shape that
drifts: one copy gets adjusted, the other three do not, and the difference only shows when two overlays appear in
sequence. A conventions test pins it.

Only the scrim is shared. The backdrop keeps its own `isolate`, `duration-100` and enter/exit animation classes,
appended after the constant, because flattening motion into the constant would trade a real affordance for a tidier
value.

`DialogContent` is thick glass (`material-glass-thick`) in place of `bg-popover`, its shadow and its ring. The fade is
on a `dialog-body` wrapper and the surface only grows, for the reasons in `popover.md`. The wrapper is a column and
takes its gap from the surface, so a caller's `gap-*` and `p-*` still go on the content. `surface='none'` is for a
dialog that is a picture and nothing else. It is never taller than the screen, and what scrolls in it is the caller's.

With the on-screen keyboard up it stands in the middle of what is left to see, and is no taller than that. UI SDK writes
`data-keyboard` and `--visual-viewport-*` on it; `dvh`, which the resting limit reads, does not know of a keyboard.
While a reader has zoomed in it stands as without a keyboard. `ResponsiveDialogBody` then scrolls to the field that has
the focus, which UI SDK does in a sheet and not in a dialog. That goes when UI SDK does it in both.

With another dialog open over it, it is clipped out of sight (`OVERLAY_UNDER_CLASSNAME`). Both stand in the middle of
the screen, so the taller showed past the shorter's edges.

`DialogContent` also accepts an `overlayProps` object and forwards it to the backdrop, so `responsive-dialog` can force
its own when nothing above it is open. An overlay inside another draws no backdrop (`data-nested:hidden`), which is
right for a genuine nesting and wrong during a swap, where the outgoing shell is still open for the length of its exit
animation and the incoming one would appear undimmed.

Its Close takes its word as `closeLabel`, because the registry's says "Close" in every language, and is a muted circle
of 32px with a 44px target. `DialogCloseButton` is that button on its own, for a sheet that is not a `DialogContent`,
and `CloseMark` (`components/close-mark.tsx`) its look, for the Close of a popover or a toast. The footer's own Close
button went with its English word; nothing used it.

**Revert when:** the registry adopts a shared backdrop of its own, or exposes the backdrop for configuration. Until then
this is a deliberate divergence, not a missed upgrade.
