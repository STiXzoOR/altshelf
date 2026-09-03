# @altshelf/ui

Extends the root `AGENTS.md`. Rules stated there are not repeated here.

## Identity

The shared component library: shadcn components on the Luma style over Base UI primitives, the storefront components
that imitate the App Store anatomy, the icon wrapper, and `src/styles/globals.css` — the single definition of every
design token in the project. Its stories are the component gallery and the visual-regression target.

This package is **not** application code. It knows nothing about routes, the database, or which source is being
rendered; it takes props. It is also not a general-purpose design system for other projects — it exists to serve this
storefront.

## Public surface

The `exports` map, per component and per module, never a barrel:
`./components/*` for components, `./lib/*` for helpers such as `cn`, `./hooks/*` for hooks,
`./styles/globals.css` for the token stylesheet, and `./postcss.config` for consumers that need the PostCSS setup.

## When to use

Any component rendered by more than one page, any token change, any icon, and any change to how the storefront looks.

## Before building

Read `docs/patterns/components.md`, then `docs/patterns/design-system.md` if a token is involved. Try
`pnpm ui:add <name>` first — the registry version arrives with the right structure and accessibility behaviour, and
adapting it is less work and fewer bugs than writing one. Every component gets a story.

## Anti-patterns

- A Radix or `vaul` import, including one arriving through a copied snippet.
- A `lucide-react` import.
- An arbitrary Tailwind value where a token would do.
- A hard-coded colour, radius or spacing literal in a component.
- `forwardRef`, or hand-written `useMemo`/`useCallback` — this is React 19 with the compiler enabled.
- A component without a story, or a token change without `pnpm design:sync`.
