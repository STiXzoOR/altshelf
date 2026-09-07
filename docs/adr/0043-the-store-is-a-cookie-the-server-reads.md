---
title: The store is a cookie the server reads, and every catalogue read takes it
status: accepted
date: 2026-09-07
decision:
  The reader's store — all, PAL, Classic or SideStore — lives in the `altshelf-store` cookie. Every catalogue read that
  a page makes inside its boundary receives it as an argument and returns only what that store can install, so a page
  reflows to the store on the server. Nothing is hidden in CSS, and no page carries a store control of its own.
spec: docs/specs/2026-09-02-altshelf-design.md#73-client-state-contract
---

## Context

§7.3 put every preference in `localStorage`, with an inline script writing `html[data-store]` before first paint and a
stylesheet rule hiding any row whose `data-stores` did not name the chosen store. The reason was §7.2's static shell: a
cookie read makes a page dynamic, and the milestone that wrote §7.3 had no way to read one inside a page without giving
up the shell.

On 2026-09-07 the user chose AltStore PAL and looked at the site. The home page kept seven sections whose every row was
hidden, with their titles; the News page kept forty-five empty chins where an uninstallable app's lockup had been; a
category page kept its shelf titles over nothing; an app page kept an empty "More from" shelf; every count was the whole
catalogue's. The user's words: "when user selects a specific store the whole app should reflect the things that that
store supports and offers". Hiding rows cannot do that. What a shelf contains, whether a section exists, how many apps a
source has and whether an app can be installed at all are questions the server answers when it reads the catalogue, and
they have to be answered before the page is composed.

Since milestone 4b every catalogue read already happens inside a `<Suspense>` boundary under Cache Components, because
the catalogue is dynamic data and the shell around it is what is prerendered. A cookie read in the same place costs
nothing the database read did not already cost. The `use cache` functions cannot read the cookie themselves — a cached
function's inputs are its arguments — so the store is read once per page and passed down, and `shelves('pal')` and
`shelves('all')` are two entries under the same tag.

Three ways were on the table. Keep the CSS hiding and add server-side "is anything left" checks per section, which is
two answers to one question and still leaves the counts wrong. Put the store in the address, as a segment or a query key
on every route, which changes every link on the site for a preference and makes a shared link carry the sharer's store.
Or read a cookie on the server, which is what the App Store's own platform switcher amounts to: the choice is the
reader's and every page reflects it.

## Decision

- The store is the `altshelf-store` cookie: `all`, `pal`, `classic` or `sidestore`, a year long, `SameSite=Lax`, on the
  site's root path. An absent or unrecognised value is `all`.
- `apps/web/data/store.ts` reads it with `cookies()` from `next/headers`, and only a component inside a page's boundary
  calls it. A page's static shell never reads it.
- Every method of the hub seam and the source seam that answers with listings, sources, news or counts takes the store
  as an argument, and the repository functions in `packages/db` take the store's kinds as a scope: a row is in the store
  when `kinds && $kinds`, a source when it has such a row, and its count under the store is the count of such rows.
  `stats`, `source`, `app`, `versions` and `canonicalApp` are the same under every store; whether an app is installable
  on the store is decided from its kinds on the page.
- The sidebar's menu writes the cookie and calls `router.refresh()`. `useStore` reads the cookie. The inline script,
  `html[data-store]`, the `data-stores` attributes and the stylesheet's hiding rules are gone, and so is the store
  segmented control a source page carried on a phone.
- The search endpoint keeps its `store` query key for API callers; the browse island sends the cookie's store and puts
  nothing in the address.

## Consequences

- A shelf, a section, a chin, a count or a Get that has nothing to say for the store is not rendered. An app page under
  a store that cannot install the app says so where Get was.
- Every cached read exists up to four times, once per store, under the same tag; the indexer's invalidation is
  unchanged.
- Changing the store is a server round trip rather than a stylesheet match. The change is one click, and a page that
  reflows is what the user asked for.
- The end-to-end contract in `preferences.spec.ts` changes from "the row is hidden" to "the row is not there after the
  refresh, and the cookie survives a reload".
- The `nsfw` blur and the dismissed notices stay in `localStorage`: they decide how a thing is painted, not what the
  page contains, and the script still sets `html[data-nsfw]` before paint for the reason §7.3 gives.
