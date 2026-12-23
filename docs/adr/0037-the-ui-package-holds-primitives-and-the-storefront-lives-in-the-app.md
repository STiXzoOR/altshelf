---
title: The UI package holds primitives, and the storefront lives in the app
status: accepted
date: 2026-09-03
decision:
  `packages/ui` holds shadcn primitives, the token stylesheet and generic hooks, and nothing else. Every storefront
  component — the app row, the shelf, the cards, the chrome — lives in `apps/web/components/storefront/`, with the
  hooks that describe storefront behaviour beside them. `Pill` is deleted along with the `pill` button variant.
spec: docs/specs/2026-09-02-altshelf-design.md#8-ui-package-altshelfui
---

## Context

§8.1 gave `packages/ui` both jobs: the primitives _and_ "the storefront components that imitate the App Store anatomy".
Nineteen components were built there before the cost showed up, and it is not a matter of taste:

- **A component in a package cannot use the framework.** `next/image` owns lazy loading, the `sizes` hint, the blur
  placeholder and the AVIF/WebP transform; `next/link` owns prefetching. Neither can be imported by a package that must
  not depend on Next, so `app-icon` hand-rolled a tile-under-image trick and every internal destination was a bare `<a>`
  that reloads the document.
- **`apps/web` was already configured for it.** `apps/web/components.json` maps `ui` to `@altshelf/ui/components` and
  `components` to `@/components` — the split was declared before anything was written into the wrong half.
- **§7.1 already said where they go**: "cross-feature reusables in `components/`". The storefront components are read by
  both the `(single)` group and the `(hub)/sources/[slug]` tree, which is exactly that.

Separately, `Pill` had no reason to exist at all. Luma's button base is `rounded-4xl` — `calc(0.625rem * 2.6)`, 26px, on
a control 32px tall — so the registry's default _is_ the App Store's Get pill. The `pill` variant was `default` plus
`uppercase`, and the component was a wrapper around a wrapper.

## Decision

`packages/ui` keeps the primitives (`src/components/`), the token stylesheet, `lib/`, and hooks that describe no product
— `use-mobile`, `use-preference`, `use-copy`, `use-share`, `use-prefers-reduced-motion`. It exports no `./storefront/*`.

`apps/web/components/storefront/` holds the nineteen storefront components, `apps/web/hooks/` the three that describe
storefront behaviour — `use-store`, `use-tab-bar-hide`, `use-scroll-collapse` — and `apps/web/stories/` their stories.
Storybook's config globs both trees, so the gallery is unchanged.

Those components use the framework: `next/image` with a `remotePatterns` allowlist generated from the registry,
`next/link` for internal destinations, and no `'use client'` unless the file needs state, an effect or a browser API.
Ten of the nineteen are server components.

`Pill` and the `pill` variant are deleted. A Get control is `buttonVariants({ size: 'sm' })` on a `span` inside a row
that is already the link, and `<Button>` where it is a control of its own. `soft` and `glass` remain, because a
key-coloured wash and a control over an unknown screenshot are shapes the registry does not ship.

## Consequences

`packages/ui` no longer depends on `@altshelf/constants`, `culori` or `vitest-axe`: nothing in it knows what an app is.
The dependency edge runs one way, from the app to the primitives, which is what makes a second consumer — a standalone
single-source deploy, or any other app — possible without dragging the storefront along.

The image allowlist is a maintenance cost the wildcard did not have. `pnpm --filter @altshelf/web images:sync`
regenerates it and a conventions test fails when it names a host no source uses or covers under 95 % of what a fresh
list would (since 2026-12-23: an exact match failed pull requests that only added a source), and artwork from a host
outside it renders unoptimised rather than throwing, so a publisher moving their CDN degrades an image instead of
breaking a page.

Component tests move to `apps/web/__tests__/components/storefront/` and render through a local helper that supplies
`next/image`'s configuration by context. The framework normally injects that as `process.env.__NEXT_IMAGE_OPTS`, which
Vitest cannot reproduce — a `define` on a `process.env.*` key becomes a real environment variable, and an object
assigned there is the string `"[object Object]"`, truthy enough to break the component from the inside.
