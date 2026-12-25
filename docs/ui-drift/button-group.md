# button-group

**Diverges:** `ButtonGroupText`: `renderElement` and `mergeProps` from UI SDK stand in for Base UI's `useRender` and
`mergeProps`.

**Why:** ADR 0049. Every unstyled primitive comes from UI SDK, and shadcn stays the source of the anatomy, the names and
the classes.

**Revert when:** ADR 0049 is replaced, or the registry ships a UI SDK style of its own.
