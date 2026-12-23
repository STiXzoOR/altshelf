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

## The storefront components

`components/storefront/` holds the components that compose `@altshelf/ui`'s primitives into the App Store's
anatomy — the app row, the shelf, the cards, the chrome. They live here rather than in the package because they
use the framework: `next/image`, `next/link`, and server rendering by default (ADR 0037).

Images go through `next/image`, and `remotePatterns` is an allowlist generated from the catalogue's artwork by
`pnpm images:sync` rather than `hostname: '**'`, which would make `/_next/image` a proxy for anything. Artwork from
a host outside the list renders unoptimised — `isOptimisableImage` decides — because a publisher moving their CDN
should cost an optimisation, not a page.

Component tests render through `__tests__/helpers/render.tsx`, which supplies `next/image`'s configuration by
context. Vitest cannot reproduce the `process.env.__NEXT_IMAGE_OPTS` the framework injects at build.

## Anti-patterns

- A component in `app/` that another page would want.
- Fetching a third-party feed at request time instead of reading what the indexer stored.
- A `use client` boundary higher than it needs to be, dragging a subtree into the browser bundle.
- An end-to-end test that asserts a screenshot without a committed baseline.
- Importing from `@altshelf/db` directly in a page instead of going through the repository interface.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
