# tooltip

**Diverges:** the parts are UI SDK's, and there is no portal, positioner or provider among them.

**Why:** ADR 0049. Every unstyled primitive comes from UI SDK, and shadcn stays the source of the anatomy, the names and
the classes. The part's own `data-slot` gives way to the registry's name through `slotted` in `lib/slot.ts`, because a
UI SDK part yields that attribute only to the element in its `render`. The popup is placed by its own content part in
the browser's top layer, and it is rendered into the body (`hooks/use-body.ts`), so it is never inside the tree of what
opened it. `TooltipProvider` is a context of ours that carries `delay`: UI SDK shares the warm-up between tooltips
without one. A closed tooltip stays in the page, hidden, so its words describe the trigger before it opens. It keeps 5px
from the screen's edge and its arrow 5px from its corner, as on Base UI, where UI SDK's own defaults are 8 and 6.

**Revert when:** ADR 0049 is replaced, or the registry ships a UI SDK style of its own.
