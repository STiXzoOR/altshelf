# @altshelf/db

Extends the root `AGENTS.md`. Rules stated there are not repeated here.

## Identity

The Drizzle schema, the snapshot it lives in, and the repository interface every reader goes through. A SQLite file
holds sources, apps, listings, versions and news in the canonical shape, because a quarter of feeds are offline at any
moment and pages must render anyway; the indexer writes that file and the deployment carries it (ADR 0044), so no
page reaches a network database and nothing waits on one.

This package is **not** a place for business rules or for HTTP. It stores and returns; deciding what a feed means is
`@altshelf/core`'s job and deciding what to fetch is the indexer's. The one exception is the catalogue row, which
`recompute-catalog.ts` works out from everything the snapshot holds: the canonical listing, the category, whether it is
an emulator, and the labels.

## Public surface

The `exports` map: the schema, the snapshot's open, create and publish, and the repository functions. Pages and route handlers import the
repository, never the tables — that seam is what keeps the interface testable without a database and free to change
schema underneath.

Source lands in milestone 3 (spec section 6).

## When to use

A schema change, a migration, a new query the application needs, or an index to make one fast.

## Before building

Read spec section 6 and `docs/patterns/data.md`. Tests run against the snapshot's own SQL in memory
(`src/test.ts`), and a published file gains a new column through `src/snapshot/upgrade.ts`. An upsert must be idempotent
and an unchanged content hash must skip the write — those are tested behaviours, not optimisations.

## Anti-patterns

- A query built in a page or a route handler instead of behind the repository.
- A new column that `upgrade.ts` cannot add to the published file.
- A write that runs even when the content hash is unchanged.
- Storing a feed variant instead of the canonical shape.
