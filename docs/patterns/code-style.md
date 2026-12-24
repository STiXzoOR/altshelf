# Code style

Read this before writing a function signature or pulling a value out of an object. The shape of code in this repository,
imperative, with good and bad pairs taken from files that exist.

Sections are numbered because `lint/altshelf-style.mjs` cites them by number in its diagnostics: a developer who hits
`altshelf-style/no-object-destructuring` is sent to §5 and has to find §5 there. Renumbering is a breaking change to the
lint messages.

Formatting is oxfmt and linting is oxlint; neither is negotiable and neither is worth arguing with in review. Run
`pnpm check`. Deeper rules live in their own files and are not repeated here — `docs/patterns/components.md`,
`docs/patterns/testing.md`, `docs/patterns/forms.md`, `docs/patterns/index-files.md` and
`docs/patterns/localisation.md`.

## 1. File and folder naming

kebab-case, everywhere, with no exceptions. A file exports one main thing and is named after it:
`packages/core/src/normalize-app.ts` exports the app normaliser. Hooks are `use-<thing>.ts`.

```
GOOD  packages/ui/src/components/button.tsx
GOOD  packages/core/src/normalize-app.ts
GOOD  packages/cli/src/commands

BAD   packages/ui/src/components/Button.tsx
BAD   packages/core/src/normalizeApp.ts
```

There is no `index` file anywhere in this repository, and that is a separate rule with its own reasoning — see
`docs/patterns/index-files.md`.

## 2. Imports

Order is enforced by `simple-import-sort` running as an oxlint plugin and fixed by `pnpm lint:fix`. External packages,
then workspace packages, then app-local absolute imports, then relative ones.

Use `import type` for a type-only import. Import a workspace package by its published specifier and its deep path, never
by a relative path across packages and never from a barrel, because there are none.

### GOOD

```ts
import { Button as ButtonPrimitive } from '@ui-sdk/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@altshelf/ui/lib/utils'
```

### BAD

```ts
import { cn } from '../../../ui/src/lib/utils'
import { Button } from '@altshelf/ui'
```

The first reaches across a package boundary by relative path, so the file only works from where it currently sits. The
second imports from a barrel that does not exist.

## 3. Component definition style

Plain `function` declarations. React 19, so no `forwardRef`, no `displayName` and no manual `memo` — refs are an
ordinary prop. `packages/ui/src/components/button.tsx` is the reference shape.

### GOOD

```tsx
function Button({ className, variant = 'default', size = 'default', ...props }: ButtonProps) {
  return <ButtonPrimitive data-slot='button' className={cn(buttonVariants({ variant, size, className }))} {...props} />
}
```

### BAD

```tsx
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>((props, ref) => {
  return <button ref={ref} {...props} />
})
Button.displayName = 'Button'
```

The rest of the component rules — UI SDK over Radix, Hugeicons over Lucide, `data-slot`, `cn`, tokens over arbitrary
values — are in `docs/patterns/components.md`.

## 4. Props typing

Type props from the primitive underneath. Do not re-list by hand what the library already ships, because the
hand-written copy is wrong the moment the library adds a prop.

- Wrapping a UI SDK primitive: `ComponentProps<typeof ButtonPrimitive>`.
- Wrapping a native element: `React.ComponentProps<'button'>`.
- Variants from `cva`: `VariantProps<typeof buttonVariants>`.
- Adding extras: intersect, or extend an interface.

### GOOD

```tsx
function Button(props: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  // …
}
```

### BAD

```tsx
interface ButtonProps {
  onClick?: (event: React.MouseEvent) => void
  disabled?: boolean
  // …and the other thirty you have now forgotten.
}
```

Optional callbacks are `?:`, never `| undefined`. Derive narrowed shapes with `Pick`, `Omit` and `Extract` from a single
source of truth rather than restating them.

### Every object type in a signature is declared and referenced by name

An anonymous `{ … }` in a parameter or a return position cannot be imported, extended or renamed. A caller who needs it
re-types it by hand, and then there are two copies that drift.

### GOOD

```ts
export interface FetchedBytes {
  bytes: Uint8Array
  lastModified: string | null
}

export async function fetchBytes(io: Io, url: string): Promise<FetchedBytes> {
  // …
}
```

### BAD

```ts
export async function fetchBytes(io: Io, url: string): Promise<{ bytes: Uint8Array; lastModified: string | null }> {
  // …
}
```

The exception is a signature that is itself a member of an already-named type — an event map, or a structural mirror of
an external API such as `getViewport(params: { scale: number })`. There the surrounding type is the name, so the inline
members are already reachable. `packages/cli/src/io.ts` is the worked example: every seam it defines is a named
interface, which is why a test can substitute one.

Enforced by `altshelf-style/no-inline-object-type`.

## 5. Object destructuring

Two reasons exist. A real default, because it has to be written somewhere. A `...rest` filter, because it cannot be
expressed any other way. Everything else reads better through the object: `manifest.variants` says where the value came
from and `const { variants }` does not, and the difference matters most in a long function where the declaration has
scrolled off.

### GOOD

```ts
const fetched = await fetchBytes(io, url)
return { bytes: fetched.bytes, url }
```

```ts
// A real default.
const { variant = 'default' } = props

// A rest filter, which needs destructuring.
const { className, ...rest } = props
```

### BAD

```ts
const { bytes, lastModified } = await fetchBytes(io, url)
```

```tsx
export function Button({ label, onPress }: ButtonProps) {
  return <button onClick={onPress}>{label}</button>
}
```

Hook returns are not an exception. Name the object and read through it, so that every read says which hook the value
came from:

```ts
// BAD — the keys float free of their source.
const { data, isPending } = useSourceQuery()

// GOOD
const sourceQuery = useSourceQuery()
// … sourceQuery.data, sourceQuery.isPending
```

Do not destructure in the parameter list and then again in the body; pick one. When you compose classes, always
`cn(<base>, className)` with the base first, so a caller's class wins on conflict. Four or more properties in a
destructure go one per line.

Array destructuring is untouched: it has no member-path alternative. Only PascalCase-named functions are treated as
components, so a callback with a framework-shaped parameter bag — a `.map`, a render prop, a route handler's context —
is left alone. Tests and stories are excluded; fixture setup is not product code.

Enforced by `altshelf-style/no-object-destructuring`.

## 6. Inside a function body

- `camelCase` for variables and refs. No abbreviations beyond the common ones — `id`, `url`, `req`, `res`, `el`.
- Booleans read as adjectives: `isPending`, `hasPermission`, `canInstall`.
- Compute derived values in render or with `useMemo`. A `useEffect` that only sets state from props is a bug wearing a
  hook.
- Always brace a control-flow body. `if`, `else`, `for`, `while` and `do` get `{}` even for a single statement, because
  the next edit — a log line, an inserted early return — silently changes what the branch controls. `curly` is an error.

### GOOD

```ts
if (!entry) {
  return null
}
```

### BAD

```ts
if (!entry) return null
```

## 7. `'use client'` marks a boundary, not a leaf

Put it at the top of the file that first needs a hook, a browser API or an event handler; everything it imports
inherits. A leaf primitive with no hooks does not get one — `packages/ui/src/components/button.tsx` has none, and that
is deliberate, because a consumer picks its own boundary.

### GOOD

```tsx
'use client'

import { useState } from 'react'
```

### BAD

```tsx
// A server component tree, forced into the client bundle by a directive
// on a primitive that never needed it.
'use client'

export function Badge(props: BadgeProps) {
  return <span>{props.label}</span>
}
```

Server components do not get the directive. `cookies()` and `headers()` are async and may only be called in a server
component, a server action or a route handler; calling them in a client file typechecks and throws at runtime.

## 8. Hooks

Named `use-<thing>.ts`, exporting `useThing`. Return an object with named keys, not a tuple — a tuple is only right when
mirroring a React API such as `useState`. Type the return with a named `UseThingResult` interface once it exposes four
or more keys, which §4 requires anyway.

Every reactive value goes in the dependency array. Do not silence the rule without writing why on the line above.

## 9. Stateless is a function, stateful is a class

Pure helpers, formatters, predicates and parsers are exported functions — that is most of `packages/core/src`. A class
appears when the thing models long-lived state, holds a resource or composes events.

Do not write a class whose members are all static; export functions instead. Do not write `createThing()` returning an
object of methods unless it genuinely closes over state, in which case a class says so more plainly.

### GOOD

```ts
export function normalizeFeedDate(value: unknown): string | null {
  // …
}
```

### BAD

```ts
export class DateUtils {
  static normalize(value: unknown): string | null {
    // …
  }
}
```

## 10. Errors are narrowed, not swallowed

Catch `unknown` and narrow it. Map the cases a caller can act on to a typed error and re-throw the rest — a parse
failure that a caller must distinguish from an empty feed is exactly what `packages/core/src/feed-error.ts` exists for.

### GOOD

```ts
try {
  return await io.fetch(url)
} catch (error) {
  if (error instanceof TypeError) {
    throw new FeedError('unreachable', { cause: error })
  }
  throw error
}
```

### BAD

```ts
try {
  return await io.fetch(url)
} catch {
  return []
}
```

The caller now cannot tell a network failure from a source with no apps, and the difference is the whole point.

## 11. Anti-patterns

Each of these is caught by lint, types, a conventions test or review.

- **`any`.** Use `unknown` and narrow. A genuine adapter seam takes a comment saying why.
- **An `index` file, or any barrel.** See `docs/patterns/index-files.md`.
- **`lucide-react`, `@radix-ui/*`, `radix-ui` or `vaul`.** Icons are Hugeicons through
  `packages/ui/src/components/icon.tsx`; primitives are UI SDK.
- **A version literal in a manifest.** Versions live in the catalog; a manifest says `catalog:`.
- **`node:fs`, `fetch`, `process.cwd()` or `Date.now()` inside a CLI command.** They come from the `Io` seam in
  `packages/cli/src/io.ts`, which is what makes a command testable at all.
- **Fetching a third-party feed anywhere but the indexer's fetcher**, and never from the browser.
- **Raw `fetch` in a test.** MSW, always — see `docs/patterns/testing.md`.
- **`toLocaleString()` with no locale.** See `docs/patterns/localisation.md`.
- **Object destructuring with no default and no `...rest`.** See §5.
- **An anonymous `{ … }` in a parameter or return type.** See §4.
- **A brace-less `if`, `else`, `for` or `while`.** See §6.
- **A bundle identifier, file name, hash or build number on screen.** Nothing technical is shown to a visitor.
- **An absolute local path, a home directory or a machine name in a commit.** This repository is destined to be public.

## 12. Types are checked by `tsrs`

`tsrs` is the oxc project's Rust port of the TypeScript compiler. Every `typecheck` script runs it, and oxlint finds it
by itself for the type-aware rules. It gave the same answers as `tsc` in every workspace, in half the time. `typescript`
stays installed because Next needs it to build, `tsdown` to write declarations, and an editor for its language server.

The way back, should the two ever disagree: put `tsc` in place of `tsrs` in the `typecheck` scripts, and run oxlint with
`OXLINT_TSGOLINT_PATH=node_modules/.bin/tsgolint`, which is why `oxlint-tsgolint` stays installed too.
`type-checking.test.ts`, among the conventions tests, asks for `tsrs` in every script and runs it, so it changes in the
same commit.

Every TypeScript file belongs to its workspace's `tsconfig.json`, scripts and configuration files included. A file that
no `include` names is a file nobody checks. The only exception is `lint/__tests__/fixtures`, which is wrong on purpose.

## 13. Most lint rules come from Cloudflare's preset

`oxlint.config.ts` extends `@cloudflare/oxlint-config`, and what it says itself wins: our severities, our options and
the house plugin, which holds §4 and §5. The preset is where `no-explicit-any` (§11), `exhaustive-deps` (§8), and the
`no-unsafe-*` rules, which find a value nobody has given a type, come from.

- **A rule of the preset is on unless `LEFT_OUT` names it.** An entry gives the section the rule contradicts, or why it
  finds nothing worth fixing here. `lint-preset.test.ts` compares the list with what oxlint really runs, so a new
  version of the preset cannot switch a rule on or off unseen. It also holds what the preset's overrides turn off for
  some files.
- **To add a rule** of the preset, take its line out of `LEFT_OUT` and fix what it finds in the same pull request. One
  the preset does not have goes under `rules`.
- **To leave a rule out**, add it to `LEFT_OUT` with the reason. For a single file, write an override that says why.
  Never silence a finding with a comment.
- **The preset has overrides of its own**, for TypeScript and for tests, and they win over our `rules`. A rule they set
  is answered in our `overrides`.

## Why §4 and §5 are lint errors rather than conventions

Both conventions predate the rules and both kept losing, because destructuring and inline object types are the
overwhelming default in public React and TypeScript. A line in a document loses to that. A lint error does not.
