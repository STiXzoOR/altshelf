# item

**Diverges:** the extra-small size does not carry the registry's `in-data-[slot=menu-content]:p-0`.

`renderElement` and `mergeProps` from UI SDK stand in for Base UI's `useRender` and `mergeProps` (ADR 0049).

**Why:** the registry added it for a menu whose slot is `menu-content`. Ours is `dropdown-menu-content`, which the class
beside it already covers, so here it would select nothing.

**Revert when:** the component is next taken from the registry. It is upstream's change, not taken yet, rather than a
decision of ours.
