# radio-group

**Diverges:** the group is UI SDK's `RadioGroup`, `Radio` and `RadioIndicator`.

**Why:** ADR 0049. Every unstyled primitive comes from UI SDK, and shadcn stays the source of the anatomy, the names and
the classes. The part's own `data-slot` gives way to the registry's name through `slotted` in `lib/slot.ts`, because a
UI SDK part yields that attribute only to the element in its `render`. A radio is a real `button` beside its hidden
input, where Base UI drew a `span`, so it takes the hand cursor every button here has.

**Revert when:** ADR 0049 is replaced, or the registry ships a UI SDK style of its own.
