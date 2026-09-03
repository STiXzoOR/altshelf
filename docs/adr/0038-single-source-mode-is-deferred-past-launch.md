---
title: Single-source mode is deferred past launch, and its shape is left open
status: accepted
date: 2026-09-03
decision:
  Single-source mode ships after the public release, not in milestone 4. Milestone 4 delivers the source storefront at
  `/sources/<slug>` only. Whether the standalone deployment is this app under an environment variable, a second app in
  the monorepo, or a site scaffolded by `@altshelf/cli` is deliberately not decided here.
spec: docs/specs/2026-09-02-altshelf-design.md#79-single-source-mode
---

## Context

§7.9 describes a second deployment of `apps/web`: two environment variables, no database, a `data/single/*` layer that
fetches one feed, and a `proxy.ts` that rewrites `/`, `/apps`, `/apps/*` and `/news` to a `(single)` route group. It is
the "Deploy your own" story — a publisher runs the AltShelf storefront for their own feed.

Three things came up while starting the routes.

**A route group is invisible in the URL.** `app/(single)/page.tsx` and `app/(hub)/page.tsx` both resolve to `/`, and
Next refuses to build two files claiming one path. Milestone 4 does not hit this, because the hub's own home, browse and
news are milestone 5's — but milestone 5 hits it immediately. And because `(single)` would already own `/`, the proxy
has nothing to rewrite _to_: the rewrite §7.9 describes can only exist if the single-source pages live at some other
path first.

**A standalone deployment would still contain the hub.** One repository, one `next build`: the hub routes are in the
artifact whether or not they can be reached. Next code-splits, so nobody downloads them, but `/sources/<slug>` in a
standalone deployment is a public URL reaching for a database that is not configured. The proxy can hide it; it cannot
make it absent. Making it genuinely absent means a second app and a shared, Next-aware storefront package — a structural
change with an ADR of its own, not a subsection of a storefront pull request.

**Nothing is deployed yet.** The feature has no users. It was costing three of Part C's nine tasks — the feed data
layer, the `(single)` route group and the proxy — and forcing a routing decision whose consequences land in milestone 5,
before there was any operational experience to decide it with.

What the deferral does _not_ cost: §16 used a single-source deploy of STiX to prove the Astro site can retire, but STiX
Apps is itself a registry entry (ADR 0003), so `/sources/stix` on the hub carries the same content and retires it just
as well. Milestone 7 moves that content regardless.

## Decision

Single-source mode is milestone 8's, alongside the "Deploy your own" README section that markets it. Milestone 4 ships
the source storefront at `/sources/<slug>` and its app, versions and news pages.

The catalogue repository seam in `apps/web/data/repository.ts` is built now regardless. It is not there for
single-source mode: `docs/patterns/data.md` requires pages to read through a repository whether or not a second
implementation ever exists, because a page that builds its own query couples the interface to the schema and cannot be
tested without a database. The second implementation, when it comes, satisfies the interface rather than duplicating the
pages — which is what §7.9 always claimed the seam was for.

Its shape stays open. All four of these remain on the table and none is chosen here:

|     | Shape                                                                  | The trade                                                                                                                                                                  |
| --- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A   | `(single)` owns `/`, the proxy gates by mode                           | Fewest files; collides with the hub's home, and the group has to move when it does                                                                                         |
| B   | `(single)` under an internal segment the proxy rewrites into           | §7.9 becomes literally true and nothing collides; one internal path the proxy must hide in hub mode                                                                        |
| C   | A second app plus a shared, Next-aware storefront package              | The hub is genuinely absent from the standalone build; costs moving the storefront components out of `apps/web`, superseding part of ADR 0037, and a second Vercel project |
| D   | Not a deployment of this repository — `@altshelf/cli` scaffolds a site | "Deploy your own" becomes a template rather than an environment variable; removes the feature from `apps/web` entirely                                                     |

## Consequences

The `(single)` route group, `apps/web/data/single/*` and `proxy.ts` do not exist. `ALTSHELF_MODE` and
`ALTSHELF_SOURCE_URL` are not read anywhere, and the one-fetcher allow-list stays at exactly one entry — the indexer's
fetcher — rather than gaining the exemption §7.9 would have needed.

`/` keeps the placeholder page until milestone 5's hub home replaces it. That is the visible cost: milestone 4 ships a
site whose root is not yet a page anyone would visit.

`repository()` returns one implementation, so the seam's second consumer does not exist to prove it. A seam with one
implementation tends to leak assumptions about that implementation, and the mitigation is only that the interface is
written in view types rather than rows, with `one-repository.test.ts` failing the build on any page that reaches past
it. A reviewer picking this up should expect the interface to need adjusting when the feed implementation arrives, and
should treat that as the design working rather than as a mistake.

Recorded in the milestone table in §16 and in the deferral table of the milestone 4 plan.
