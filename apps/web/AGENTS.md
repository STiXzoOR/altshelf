# @altshelf/web

Extends the root `AGENTS.md`. Rules stated there are not repeated here.

## Identity

The Next.js App Router application: the hub, every source storefront, the public API route handlers, and single-source
mode. It also hosts Storybook for `packages/ui`, owns the Playwright end-to-end suite, and holds the conventions tests
that police the whole repository.

This workspace is **not** where shared components live. A component that more than one page renders belongs in
`packages/ui`. It is also not where feed parsing, database access or fetching happens — it reads through the
repository interface and renders.

## Public surface

The deployed site. Routes under `app/` are the surface: the hub pages, `/sources/<slug>` and its sub-pages, the
submit flow, and the API route handlers. Nothing here is imported by another workspace.

`public/` carries the published design system — `design.md` and `brand.css` — and the built STiX feeds.

## When to use

A page, a layout, a route handler, a server action, Storybook configuration, an end-to-end test, or a conventions
test that must hold across the repository.

## Before building

Read `docs/patterns/data.md` before fetching anything and `docs/patterns/forms.md` before adding a form. Check
`packages/ui/src/components` before writing a component here — if it is not page-specific, it belongs there.
Conventions tests go in `__tests__/conventions/`; they read files from the repository root and assert a rule, so
prefer one that fails loudly over a comment nobody reads.

## Anti-patterns

- A component in `app/` that another page would want.
- Fetching a third-party feed at request time instead of reading what the indexer stored.
- A `use client` boundary higher than it needs to be, dragging a subtree into the browser bundle.
- An end-to-end test that asserts a screenshot without a committed baseline.
- Importing from `@altshelf/db` directly in a page instead of going through the repository interface.
