# toggle-group

**Diverges:** the group and its items are UI SDK's `ToggleGroup` and `Toggle`.

**Why:** ADR 0049. Every unstyled primitive comes from UI SDK, and shadcn stays the source of the anatomy, the names and
the classes. The part's own `data-slot` gives way to the registry's name through `slotted` in `lib/slot.ts`, because a
UI SDK part yields that attribute only to the element in its `render`.

**Revert when:** ADR 0049 is replaced, or the registry ships a UI SDK style of its own.
