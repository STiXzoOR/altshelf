# tabs

**Diverges:** the inactive trigger is `text-foreground`, where Luma ships `text-foreground/60`.

The parts are UI SDK's `Tabs`, `TabsList`, `TabsTab` and `TabsPanel` (ADR 0049), named as the registry names them
through `slotted` in `lib/slot.ts`. The chosen tab says `data-selected` where the registry reads `data-active`, and
`activation` is `manual`: the arrows move and Enter chooses, as they did on Base UI.

**Why:** ADR 0042's foreground is the App Store's `--systemPrimary`, black at .88, so the registry's sixty per cent
compounds to .53 and the label measures 4.2 on the muted track — under AA, and axe fails the screenshots' device switch
on it. `apps.apple.com`'s `.segment` sets no colour of its own: an unselected segment inherits the primary label, and
only the selected one paints white under it. The trigger does the same.

**Revert when:** the foreground token stops carrying an alpha. Then the registry's sixty per cent reaches AA again and
the divergence buys nothing.
