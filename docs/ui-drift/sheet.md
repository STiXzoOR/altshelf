# sheet

**Diverges:** the backdrop's position, stacking, scrim colour and blur come from `OVERLAY_CLASSNAME` in `lib/overlay.ts`
rather than being typed inline.

**Why:** §8.2 requires one scrim across `dialog`, `alert-dialog`, `drawer` and `sheet`, so that a dialog opened after a
drawer does not read as a different product. The registry types `bg-black/30` out four times, which is the shape that
drifts: one copy gets adjusted, the other three do not, and the difference only shows when two overlays appear in
sequence. A conventions test pins it.

Only the scrim is shared. The backdrop keeps its own 150 ms opacity transition, appended after the constant, because
flattening motion into the constant would trade a real affordance for a tidier value.

`SheetContent` is thick glass (`material-glass-thick`) in place of `bg-popover`, its shadow and its one-sided border. It
comes from past its own edge and fades nothing, where the registry's slides 40px and fades: glass under an opacity is a
grey pane until it is whole.

The parts are UI SDK's `Dialog` (ADR 0049), as the registry's are Base UI's `Dialog`, and not its `Drawer`. A sheet here
slides in 200 ms; `Drawer` would carry it in on a spring, and is a second engine for every page to load. There is no
`SheetPortal`: the sheet is rendered into the body (`hooks/use-body.ts`).

There is no Close built in: the registry's says "Close" in English, and the one caller that wants a Close places its
own.

**Revert when:** the registry adopts a shared backdrop of its own. Until then this is a deliberate divergence, not a
missed upgrade.
