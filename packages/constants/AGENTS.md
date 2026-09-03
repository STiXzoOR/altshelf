# @altshelf/constants

Extends the root `AGENTS.md`. Rules stated there are not repeated here.

## Identity

The vocabulary every other workspace agrees on: the view types a storefront component reads, and the closed sets
that decide what an interface may offer. It is a consumable and nothing else — no build step, no side effects, no
runtime dependency beyond a type import of `@altshelf/core`.

It exists because these belonged to nobody. The view types lived in `packages/ui/src/lib`, which made
`apps/web` import a component library to name the shape of a row; the store table lived in the same place, which
made a fact about AltStore clients a fact about the interface.

## Public surface

`./catalog` for the view types, `./stores` for the store vocabulary, `./test-support/catalog` for the fixture
corpus that stories and tests both render. One module per export, never a barrel.

## When to use

A type or a constant that more than one workspace needs and neither owns. A value only `packages/ui` reads stays in
`packages/ui`; a value only the database writes stays in `packages/db`.

## Before building

A view type here is not a database row and not a feed shape. `apps/web/data` maps a row to one of these, which is
what keeps a Drizzle column from reaching a component. `packages/core` owns the canonical feed shape and this
package imports `Kind` from it as a type rather than restating it.

## Anti-patterns

- A string a visitor reads. Labels are translatable and arrive as props — `docs/patterns/localisation.md`.
- A value with one consumer. That is not shared vocabulary, it is that consumer's detail.
- A runtime import of `@altshelf/core`. Type-only, so nothing is pulled into a browser bundle.
- Re-declaring a term `CONTEXT.md` already defines under a different name.
