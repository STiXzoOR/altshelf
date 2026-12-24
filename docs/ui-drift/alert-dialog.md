# alert-dialog

**Diverges:** four changes.

1. The backdrop's position, stacking, scrim colour and blur come from `OVERLAY_CLASSNAME` in `lib/overlay.ts` rather
   than being typed inline. §8.2 requires one scrim across the four overlay components, so that a dialog opened after a
   drawer does not read as a different product; the registry types `bg-black/30` out four times, which is the shape that
   drifts. A conventions test pins it. Only the scrim is shared — the backdrop keeps its own `isolate`, `duration-100`
   and enter/exit animation classes, appended after the constant.

2. `AlertDialogContent` accepts an `overlayProps` object and forwards it to the backdrop.

3. The parts are UI SDK's `AlertDialog` (ADR 0049), named as the registry names them through `slotted` in `lib/slot.ts`,
   and rendered into the body (`hooks/use-body.ts`). There is no `AlertDialogPortal`. The popup's, the title's and the
   description's classes are constants, because `responsive-alert-dialog` wears them on a dialog: UI SDK's alert dialog
   cannot present as a sheet.

4. The popup is thick glass (`material-glass-thick`) that grows, with the fade on an `alert-dialog-body` wrapper inside
   it, as `dialog.md` says of the dialog's.

**Why (2):** a question raised from inside another overlay draws no backdrop of its own (`data-nested:hidden` in
`OVERLAY_CLASSNAME`), which is right for a genuine nesting and wrong during a swap, where the outgoing one is still open
for the length of its exit animation. The caller that knows it is a swap says so here.

**Revert when:** the registry adopts a shared backdrop, or exposes the backdrop for configuration itself.
