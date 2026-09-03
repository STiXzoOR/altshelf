# sidebar

**Diverges:** three changes, all in `SidebarProvider`.

1. `SIDEBAR_COOKIE_NAME`, `SIDEBAR_COOKIE_MAX_AGE` and the `document.cookie` write in `setOpen` are gone.
2. Open state is persisted through `usePreference('sidebar', …)`, which is localStorage, instead.
3. `SIDEBAR_WIDTH` is `260px` where the registry ships `16rem`.

**Why (1 and 2):** the registry's RSC example reads `sidebar_state` in the layout to render the correct state on the
server. Spec §7.2 forbids a page reading cookies or headers at all: one read makes every page dynamic and the static
shell §7.2 is built on disappears. §7.3 already routes every other preference through localStorage, so the sidebar joins
them rather than being the one exception.

The cookie _write_ on its own would have been harmless — it is the server-side read that is fatal. It is removed anyway,
because a value nobody writes is a value nobody is tempted to read. ADR 0032 carries the full reasoning.

**Why (3):** 260px is the measured width of the Astro sidebar and §15 compares rendered pixels. The registry's `16rem`
is 256px — close enough to look right, wrong enough to fail parity. `SIDEBAR_WIDTH_MOBILE` and `SIDEBAR_WIDTH_ICON` are
untouched.

The `b` keyboard shortcut is kept. It is client-side and costs nothing.

**Revert when:** never for (1) and (2) while §7.2 stands; a future registry version that persists through a
caller-supplied store rather than a cookie would let (1) and (2) fold back into a prop. (3) reverts only if the Astro
sidebar is remeasured.
