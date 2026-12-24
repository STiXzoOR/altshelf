# @altshelf/ui

Extends the root `AGENTS.md`. Rules stated there are not repeated here.

## Identity

The primitives, and nothing else: shadcn components on the Luma style over UI SDK, the icon wrapper, generic hooks,
and `src/styles/globals.css` — the single definition of every design token in the project.

This package is **not** application code, and since ADR 0037 that is enforced by what is missing from it. It knows
nothing about apps, sources or listings; it cannot import Next, so it holds nothing that wants `next/image` or
`next/link`. The storefront components that compose these primitives into the App Store's anatomy live in
`apps/web/components/storefront/`, and the hooks that describe storefront behaviour live beside them.

A hook belongs here when it describes no product — `use-device-class`, `use-prefers-reduced-motion`, `use-body`. One that names a
domain concept, or reads what this site keeps — `use-store`, `use-preference` — belongs to the app.

## Public surface

The `exports` map, per component and per module, never a barrel:
`./components/*` for components, `./lib/*` for helpers such as `cn` and `cva`, `./hooks/*` for hooks,
`./brand/<module>` for the cabinet mark, the wordmark and their colours, `./styles/globals.css` for the token stylesheet, and
`./postcss.config` for consumers that need the PostCSS setup. There is no `./storefront/*`.

## When to use

Any component rendered by more than one page, any token change, any icon, and any change to how the storefront looks.

## Before building

Read `docs/patterns/components.md`, then `docs/patterns/design-system.md` if a token is involved. Try
`pnpm ui:add <name>` first — the registry version arrives with the right structure and accessibility behaviour, and
adapting it is less work and fewer bugs than writing one. A component the site's own stories do not show gets one here.

## Anti-patterns

- A Radix or `vaul` import, including one arriving through a copied snippet.
- A `lucide-react` import.
- An arbitrary Tailwind value where a token would do.
- A token that is not shadcn's. The exceptions are named in `apps/web/__tests__/conventions/stylesheet.test.ts`, each with
  a record behind it; another is a decision, not an addition.
- A hard-coded colour, radius or spacing literal in a component.
- `forwardRef`, or hand-written `useMemo`/`useCallback` — this is React 19 with the compiler enabled.
- A component no story shows, or a token change without `pnpm design:sync`.
- A component that knows what an app, a source or a listing is. That is the app's, not this package's.
- A variant expressed as a ternary over `cn`. Variants are `cva`, the way the registry writes them.
