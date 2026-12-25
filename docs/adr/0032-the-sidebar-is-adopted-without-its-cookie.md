---
title: The sidebar is adopted from the registry, without its cookie persistence
status: accepted
date: 2026-09-03
decision:
  shadcn's `sidebar` replaces the bespoke storefront sidebar, but `SIDEBAR_COOKIE_NAME`, its max-age and the
  `document.cookie` write are removed, and open state goes through `use-preference` and localStorage instead.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

§8.2's first draft listed `sidebar` among the storefront components to be "ported one to one" from
`site/src/components/Sidebar.astro` — a 30-line `<aside>` with a lockup, five nav rows, the store switch, the theme
toggle and a GitHub link.

The registry has a `sidebar`, and it is not a small thing: 734 lines exporting twenty-five parts, built on Base UI,
including a phone off-canvas variant on `Sheet`, a rail, collapsible groups, `SidebarMenuBadge`, `SidebarMenuSub`,
`SidebarMenuSkeleton` and a keyboard shortcut. AltShelf's hub needs most of that — badges for a source's app count, a
submenu for the sources tree, skeletons while a list loads — and hand-writing it would be exactly the kind of
re-implementation §0's "nothing hand-rolled" rule exists to prevent.

It also ships one thing that cannot come with it. `SidebarProvider` persists open state to a `sidebar_state` cookie:

```
const SIDEBAR_COOKIE_NAME = 'sidebar_state'
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7
document.cookie = `${SIDEBAR_COOKIE_NAME}=${openState}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`
```

The write itself is client-side and harmless. The problem is what it is _for_: the registry's own RSC pattern reads that
cookie in the layout so the server can render the sidebar in its last-known state. §7.2 forbids that outright — "No page
reads cookies or headers, so nothing is dynamic except search and the submit action". A single `cookies()` call in the
root layout opts every route out of the static shell, and §7.10's LCP budget is written on the assumption that the shell
is prerendered.

This is a trap rather than a mistake, because the cookie write and the cookie read look independent. Leave the write in
place and the read is the obvious next step for whoever wants the sidebar to remember itself across a reload — and
nothing in the code says why they must not.

## Decision

Adopt `sidebar`, and remove the cookie entirely: the constant, the max-age and the write.

Open state goes through `usePreference('sidebar', 'open')`, which is where §7.3 already puts the store selection, the
appearance choice, the sensitive-content setting and dismissed notices. The sidebar becomes the fifth entry in a pattern
that exists, rather than the only preference in the system with its own storage mechanism.

`SIDEBAR_WIDTH` becomes `260px`, the measured value from the Astro sidebar, replacing the registry's `16rem`.
`SIDEBAR_WIDTH_MOBILE` and `SIDEBAR_WIDTH_ICON` stay as shipped. The `b` keyboard shortcut stayed at first and went on
2026-12-24: the sidebar never collapses, and the listener took the browser's own shortcut away on every page.

Every divergence is recorded in `docs/ui-drift/sidebar.md` with file, line and reason, and
`packages/ui/__tests__/components/sidebar.test.tsx` asserts the source contains neither `document.cookie` nor
`SIDEBAR_COOKIE_NAME`, so a `pnpm ui:diff` that offers the cookie back cannot be accepted by reflex.

## Consequences

Twenty-five sidebar parts arrive for the cost of one adaptation, and the phone off-canvas variant — which the Astro site
never had, because below 1000 px it simply hid the sidebar and showed a tab bar — is available if the hub wants it in
milestone 5.

The sidebar no longer renders in its remembered state on the server. On first paint it uses the default and
`use-preference` corrects it after mount, with `initializeWithValue: false` so the server and first client render agree.
For a sidebar that is `collapsible="none"` in the storefront and always visible from 1000 px, there is nothing visible
to correct; the trade only becomes real if milestone 5 makes the hub sidebar collapsible, and it is the right trade even
then.

The drift is permanent and will show up in every `pnpm ui:diff` for this component. That is the point of the ledger: the
diff is expected, the reason is written down, and the test fails if someone resolves it the other way.

**Amended 2026-09-04.** The replacement was `usePreference`, in `packages/ui`. That hook has moved to `apps/web/hooks/`
— remembering a preference is a product decision and the primitive package holds no storage — so the provider now keeps
plain component state and hands the value to its caller through `open` and `onOpenChange`, which is the registry's own
controlled shape. The decision above is unchanged: the cookie is still gone, and no page reads one. Nothing was lost in
practice, because the only sidebar this repository renders is `collapsible="none"` and has no state to remember.
