# input-group

**Diverges:** the group's focus ring and its invalid ring are drawn for any control inside it. The registry has since
excluded one inside an open popup (`[&:not(:has([popover]_…))]`).

**Why:** the registry's popups can render inside the group that opened them, and a combobox's own field would then light
the group's ring. AltShelf has no popup inside an input group.

**Revert when:** one gets a popup that renders inside it. Take the registry's selectors then.
