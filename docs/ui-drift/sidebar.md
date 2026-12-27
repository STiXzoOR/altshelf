# sidebar

**Diverges:** four changes in `SidebarProvider`, `type='button'` on `SidebarRail` so that it sends no form, and
`renderElement` and `mergeProps` from UI SDK in place of Base UI's `useRender` and `mergeProps` (ADR 0049).

1. `SIDEBAR_COOKIE_NAME`, `SIDEBAR_COOKIE_MAX_AGE` and the `document.cookie` write in `setOpen` are gone.
2. Nothing replaces it. Open state is the caller's, through the `open` and `onOpenChange` props the registry already
   accepts.
3. `SIDEBAR_WIDTH` is `260px` where the registry ships `16rem`.

**Why (1 and 2):** the registry's RSC example reads `sidebar_state` in the layout to render the correct state on the
server. Spec §7.2 forbids a page reading cookies or headers at all: one read makes every page dynamic and the static
shell §7.2 is built on disappears.

An earlier version of this record put the state through `usePreference`, which is localStorage. That hook has since
moved to `apps/web/hooks/`: remembering a preference is a product decision, and this package holds no storage of its
own. Nothing was lost — the one sidebar this repository renders is `collapsible="none"`, which has no state to remember.
A collapsible one would pass `open` and `onOpenChange`, which is how the registry itself expects to be controlled.

The cookie _write_ on its own would have been harmless — it is the server-side read that is fatal. It is removed anyway,
because a value nobody writes is a value nobody is tempted to read. ADR 0032 carries the full reasoning.

**Why (3):** 260px is the measured width of the Astro sidebar and §15 compares rendered pixels. The registry's `16rem`
is 256px — close enough to look right, wrong enough to fail parity. `SIDEBAR_WIDTH_MOBILE` and `SIDEBAR_WIDTH_ICON` are
untouched.

A row has no `tooltip`. The registry's says a row's name while the sidebar is collapsed to its icons, which this one
never is, and every page carried the code for it (2026-12-27).

The registry's shortcut, Ctrl or Cmd and B, is gone with its listener: the sidebar here never collapses, and the
listener took the browser's own shortcut away on every page (Firefox opens its bookmarks with it).

**Revert when:** never for (1) while §7.2 stands. (2) is already the registry's own controlled shape, so it folds back
the moment a future version drops the cookie. (3) reverts only if the Astro sidebar is remeasured.
