# drawer

**Diverges:** the backdrop's position, stacking and scrim colour come from `OVERLAY_CLASSNAME` in `lib/overlay.ts`
rather than being typed inline.

**Why:** §8.2 requires one scrim across `dialog`, `alert-dialog`, `drawer` and `sheet`, so that a dialog opened after a
drawer does not read as a different product. The registry types `bg-black/30` out four times, which is the shape that
drifts: one copy gets adjusted, the other three do not, and the difference only shows when two overlays appear in
sequence. A conventions test pins it.

The parts are UI SDK's `Drawer` (ADR 0049), named as the registry names them through `slotted` in `lib/slot.ts` and
rendered into the body (`hooks/use-body.ts`). What that changed:

- `side` says which edge it comes from, where the registry has `swipeDirection`, and the classes read `data-side`.
- UI SDK moves the sheet with `translate`, on a spring, and writes the backdrop's opacity as it goes. The registry's 450
  ms curve, the swipe variables and the transitions built on them are gone, because a transition would fight it.
- A sheet under another steps back by `--drawer-stack`: the same twentieth and the same 16px. It keeps its own height,
  where the registry gave it the height of the one in front.
- The bleed under a pulled sheet is gone. The registry's was transparent here already.
- The content has no `overscroll-contain`: a touch screen closes the sheet by a scroll that chains out of it.
- There is no `DrawerPortal`. The surface's classes live in `lib/sheet.ts`, which `responsive-dialog` wears too.

`DrawerContent` also accepts an `overlayProps` object and forwards it to the backdrop, for the same reason `dialog`
does.

The surface is thick glass (`material-glass-thick`), floating 8px inside the screen at `rounded-5xl`, as an iPhone's
sheet does. UI SDK leaves a bottom margin out of the resting place, so the 8 under it is a `transform`, which grows with
the sheet's own progress. A sheet under another is darkened by a layer over it, where the registry has a `brightness`
filter: a filter would put the glass out. That layer follows `--drawer-stack`, so a popover over the sheet darkens it as
a dialog does, and it comes and goes with the one above.

With the on-screen keyboard up it is no taller than what is left to see, by the `data-keyboard` and
`--visual-viewport-height` that UI SDK writes on the viewport around it. It goes on 120px under Safari's floating bars,
as far as that viewport does, or the page would show between the sheet and the keys. While a reader has zoomed in it
keeps its full height: UI SDK does not lift it then, and a short one would be out of reach. Where under 160px are left,
as on a phone on its side, a form's head makes way for its field.

**Revert when:** the registry adopts a shared backdrop of its own, or exposes the backdrop for configuration. Until then
this is a deliberate divergence, not a missed upgrade.
