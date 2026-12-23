# badge

**Diverges:** three variants the registry does not ship, `trust`, `label` and `warning`, and `renderElement` and
`mergeProps` from UI SDK stand in for Base UI's `useRender` and `mergeProps`.

**Why:** ADR 0049. Every unstyled primitive comes from UI SDK, and shadcn stays the source of the anatomy, the names and
the classes.

`trust` says who stands behind a source, in the key colour on a tint of itself. `label` says what there is to know about
one copy of an app, on the muted pair, and `warning` says it in amber where a reader may want to refuse the copy. All
three are pills at 11px bold: the registry's `rounded-3xl` and `text-xs font-medium` are one step larger and lighter
than the words around them.

**Revert when:** the variants, never. The rest, when ADR 0049 is replaced, or the registry ships a UI SDK style of its
own.
