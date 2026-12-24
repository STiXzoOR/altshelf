# dropdown-menu

**Diverges:** the parts are UI SDK's `Menu`, and there is no portal or positioner among them: `DropdownMenuContent`
places itself.

**Why:** ADR 0049. Every unstyled primitive comes from UI SDK, and shadcn stays the source of the anatomy, the names and
the classes. The part's own `data-slot` gives way to the registry's name through `slotted` in `lib/slot.ts`. The popup
is in the browser's top layer and rendered into the body (`hooks/use-body.ts`), so it is never inside the tree of what
opened it. It keeps 5px from the screen's edge, as it did on Base UI, where UI SDK's own default is 8.

- `modal` is on unless a caller says otherwise, so the page behind keeps its place as it did. UI SDK's own default only
  keeps the pointer off it.
- UI SDK tells its ticked items apart by `value`. `DropdownMenuCheckboxItem` makes one up when it is given none.
- An open submenu's trigger says `data-open`, where the registry also reads `data-popup-open`.

- `DropdownMenuContent` and its submenu are thick glass (`material-glass-thick`), where the registry blurs a layer
  behind a translucent fill. The fade is on a `dropdown-menu-body` wrapper and the surface only grows, for the reasons
  in `popover.md`. A submenu shares its menu's surface instead of repeating it. UI SDK renders it inside its menu, and
  the top layer keeps the menu's glass off it.

**Revert when:** ADR 0049 is replaced, or the registry ships a UI SDK style of its own.
