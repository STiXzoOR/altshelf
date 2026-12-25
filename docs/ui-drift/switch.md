# switch

**Diverges:** the control is UI SDK's `Switch` and `SwitchThumb`.

It also has a third size, `lg`: 52 by 32 with a white thumb of 28 in both schemes, as iOS has.

**Why:** ADR 0049. Every unstyled primitive comes from UI SDK, and shadcn stays the source of the anatomy, the names and
the classes. The part's own `data-slot` gives way to the registry's name through `slotted` in `lib/slot.ts`, because a
UI SDK part yields that attribute only to the element in its `render`. The switch is a real `button` beside its hidden
input, where Base UI drew a `span`, so it takes the hand cursor every button here has.

The `lg` size is for a row a finger turns, where the registry's 20 is too small (redesign §7.1).

**Revert when:** ADR 0049 is replaced, or the registry ships a UI SDK style of its own.
