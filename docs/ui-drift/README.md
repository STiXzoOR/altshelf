# shadcn drift ledger

shadcn is copy-in: components are vendored into `packages/ui`, not installed. That is what lets every component bend to
the App Store anatomy, and it is also why upstream fixes do not arrive on their own. This directory is where deliberate
divergence from the upstream registry is written down.

## How drift is detected

`pnpm ui:drift` is the check. It asks the registry for each component, normalises both copies through the same import
sort and formatter this repository uses, and reports only what differs after that. CI runs it on every pull request that
touches `packages/ui/src/components/`, and fails when a drifted component has no file here.

The normalisation is the whole point. `pnpm ui:diff` — the raw `shadcn add --diff` — reports all thirty-three components
on every run, because the registry ships prettier's output and we format with oxfmt and sort imports with oxlint.
Twenty-nine of those thirty-three are pure formatting. Use `pnpm ui:diff <component>` to read an individual diff once
`pnpm ui:drift` has told you which component to look at.

`packages/ui/.shadcn-baseline.json` records the project and preset state the components were installed under;
`pnpm ui:baseline` refreshes it. It is a generated file and must not contain absolute local paths — the refresh script
strips the `resolvedPaths` block for exactly that reason, because this repository is destined to be public and a home
directory in a committed file is a leak.

## The ledger

| Component      | Diverges in                                                      |
| -------------- | ---------------------------------------------------------------- |
| `alert-dialog` | the backdrop, shared through `OVERLAY_CLASSNAME`; `overlayProps` |
| `dialog`       | the backdrop, shared through `OVERLAY_CLASSNAME`; `overlayProps` |
| `drawer`       | the backdrop, shared through `OVERLAY_CLASSNAME`; `overlayProps` |
| `sheet`        | the backdrop, shared through `OVERLAY_CLASSNAME`                 |
| `sidebar`      | no cookie, `usePreference` instead, and a 260px width            |
| `sonner`       | the `theme` cast, for `exactOptionalPropertyTypes`               |
| `spinner`      | the props type, for `exactOptionalPropertyTypes` and Hugeicons   |

## Three registry items deliberately not used

Recorded here so no one adopts them later by reflex. Spec §8.2 carries the reasoning.

- **`carousel`** for `shelf`. It is embla, which replaces native `scroll-snap` with transforms. That changes iOS
  momentum, and the momentum _is_ the affordance a shelf provides.
- **`scroll-area`** for `shelf` or `screenshots`, for the same reason. It is installed, for panes that want a custom
  scrollbar.
- **`@coss/segmented-control`**, the one third-party hit across 292 registries and 2,679 items. It is a class bundle at
  `h-8.5 rounded-lg bg-muted` that would be overridden on every value, against a measured control of 2 px padding, 9 px
  radius and 28 px segments.

## Two things that look like drift and are not

- **Icons.** The registry components import `HugeiconsIcon` from `@hugeicons/react` directly rather than going through
  `components/icon`. That is what the registry emits for `"iconLibrary": "hugeicons"`, and it is what the `no-lucide`
  rule asks for. `Icon` is the house wrapper for storefront components, not a rule the vendored primitives break.
  Rewriting them would put thirteen files in permanent drift for nothing.
- **`cmdk`.** `command` is built on it, and cmdk depends on four `@radix-ui/*` packages transitively. Nothing in this
  repository imports Radix, which is what §3's `no-radix` rule governs, and nothing composes `command` yet, so no route
  bundle carries it. Noted because a dependency tree that mentions Radix at all is worth explaining once.

## When to write an entry

Write one when a component is changed away from what the registry ships **on purpose**. Not for a component that has
simply not been updated yet — that is drift the diff will report anyway, and it needs no defence.

One file per component, named after it. The entry says what was changed, why, and what would have to be true for the
change to be reverted:

```markdown
# button

**Diverges:** height is `h-9` where Luma ships `h-8`.

**Why:** the Get pill is measured from the App Store at 32 px including its border, which is `h-9` with our border box.
Luma's default reads a half-step too small beside an app icon.

**Revert when:** never, unless the App Store changes the control height. This is a deliberate design decision, not a
workaround.
```

## When not to write an entry

- A component that matches upstream. Silence is the record.
- A change that should go upstream instead. Send the pull request there; a drift entry is not a place to park a bug.
- A token change. Tokens live in `packages/ui/src/styles/globals.css` and are described by the design system document,
  not here.
