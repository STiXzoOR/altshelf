# popover

**Diverges:** the parts are UI SDK's `Popover`, and there is no positioner among them: `PopoverContent` places itself.

**Why:** ADR 0049. Every unstyled primitive comes from UI SDK, and shadcn stays the source of the anatomy, the names and
the classes. The part's own `data-slot` gives way to the registry's name through `slotted` in `lib/slot.ts`. The popup
is in the browser's top layer and rendered into the body (`hooks/use-body.ts`), so it is never inside the tree of what
opened it. It keeps 5px from the screen's edge, as it did on Base UI, where UI SDK's own default is 8.

`PopoverContent` is thick glass (`material-glass-thick`) in place of `bg-popover`, its shadow and its ring. Glass under
an opacity frosts nothing, so the registry's fade is on a `popover-body` wrapper inside it, and the surface only grows,
by a transition of `scale`: `animate-in` writes an opacity whether it is asked to or not. The slide from each side went
with it.

**Revert when:** ADR 0049 is replaced, or the registry ships a UI SDK style of its own.
