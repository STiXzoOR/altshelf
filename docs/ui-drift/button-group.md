# button-group

**Diverges:** `ButtonGroupText`: `renderElement` and `mergeProps` from UI SDK stand in for Base UI's `useRender` and
`mergeProps`. The rules for a select and for an outlined field inside a group are gone, and the last button is
`:last-child`, where the registry asks `:not(:has(~[data-slot]))`.

**Why:** Those rules were `:has()` whose reach a browser cannot tell, and they made it restyle the whole page for every
picture that loaded (`relational-selectors.test.ts`). No group here holds a select or a field.

ADR 0049. Every unstyled primitive comes from UI SDK, and shadcn stays the source of the anatomy, the names and the
classes.

**Revert when:** ADR 0049 is replaced, or the registry ships a UI SDK style of its own.
