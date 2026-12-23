# shadcn drift ledger

shadcn is copy-in: components are vendored into `packages/ui`, not installed. That is what lets every component bend to
the App Store anatomy, and it is also why upstream fixes do not arrive on their own. This directory is where deliberate
divergence from the upstream registry is written down.

## How drift is detected

`pnpm ui:drift` is the check. It asks the registry for each component, normalises both copies through the same import
sort and formatter this repository uses, and reports only what differs after that. CI runs it on every pull request that
touches `packages/ui/src/components/`, and fails when a drifted component has no file here.

The normalisation is the whole point. `pnpm ui:diff` — the raw `shadcn add --diff` — reports every component on every
run, because the registry ships prettier's output and we format with oxfmt and sort imports with oxlint. Most of that is
pure formatting. Use `pnpm ui:diff <component>` to read an individual diff once `pnpm ui:drift` has told you which
component to look at.

`packages/ui/.shadcn-baseline.json` records the project and preset state the components were installed under;
`pnpm ui:baseline` refreshes it. It is a generated file and must not contain absolute local paths — the refresh script
strips the `resolvedPaths` block for exactly that reason, because this repository is destined to be public and a home
directory in a committed file is a leak.

## The ledger

| Component       | Diverges in                                                                                                                                                                                                                                 |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `alert`         | written in the registry's shape without the registry, until `pnpm ui:add alert` next runs                                                                                                                                                   |
| `alert-dialog`  | the backdrop, shared through `OVERLAY_CLASSNAME`; `overlayProps`; on UI SDK (ADR 0049), with no portal                                                                                                                                      |
| `badge`         | on UI SDK (ADR 0049)                                                                                                                                                                                                                        |
| `button-group`  | on UI SDK (ADR 0049)                                                                                                                                                                                                                        |
| `button`        | the App Store's pill: five variants, two sizes, no press translate; on UI SDK (ADR 0049)                                                                                                                                                    |
| `dialog`        | the backdrop, shared through `OVERLAY_CLASSNAME`; `overlayProps`; on UI SDK (ADR 0049), with no portal                                                                                                                                      |
| `drawer`        | the backdrop, shared through `OVERLAY_CLASSNAME`; `overlayProps`; the popup at `rounded-2xl`, full-bleed (`--drawer-inset` 0) and square at the foot, as an iOS sheet (2026-09-07); on UI SDK (ADR 0049), which moves it; `side`; no portal |
| `dropdown-menu` | on UI SDK (ADR 0049); no portal or positioner; rendered into the body                                                                                                                                                                       |
| `input-group`   | the rings, which do not yet exclude a control inside a popup                                                                                                                                                                                |
| `input`         | on UI SDK (ADR 0049)                                                                                                                                                                                                                        |
| `item`          | the padding for a menu whose slot this package does not use; on UI SDK (ADR 0049)                                                                                                                                                           |
| `popover`       | on UI SDK (ADR 0049); no positioner; rendered into the body                                                                                                                                                                                 |
| `radio-group`   | on UI SDK (ADR 0049)                                                                                                                                                                                                                        |
| `separator`     | on UI SDK (ADR 0049)                                                                                                                                                                                                                        |
| `sheet`         | the backdrop, shared through `OVERLAY_CLASSNAME`; `overlayProps`; on UI SDK (ADR 0049), with no portal                                                                                                                                      |
| `sidebar`       | no cookie, `usePreference` instead, and a 260px width; on UI SDK (ADR 0049)                                                                                                                                                                 |
| `spinner`       | the props type, for `exactOptionalPropertyTypes` and Hugeicons                                                                                                                                                                              |
| `switch`        | on UI SDK (ADR 0049)                                                                                                                                                                                                                        |
| `tabs`          | the inactive trigger keeps the primary label colour, for AA; on UI SDK (ADR 0049)                                                                                                                                                           |
| `toggle-group`  | on UI SDK (ADR 0049)                                                                                                                                                                                                                        |
| `toggle`        | on UI SDK (ADR 0049)                                                                                                                                                                                                                        |
| `tooltip`       | on UI SDK (ADR 0049); no portal, positioner or provider; rendered into the body                                                                                                                                                             |

## Four registry items deliberately not used

Recorded here so no one adopts them later by reflex. Spec §8.2 carries the reasoning.

- **`carousel`** for `shelf`. It is embla, which replaces native `scroll-snap` with transforms. That changes iOS
  momentum, and the momentum _is_ the affordance a shelf provides.
- **`scroll-area`** for `shelf` or `screenshots`, for the same reason. Nothing else wanted it either, so it is not
  installed.
- **`avatar`** for `app-icon`. It mounts no `img` until the artwork has loaded and preloads eagerly, so `loading='lazy'`
  never applies and a hundred-row source page issues a hundred requests at mount. Its fallback is a state rather than a
  layer, so a slow icon leaves a hole that fills in, where a plain image over a tile leaves the tile. It is not
  installed.
- **`@coss/segmented-control`**, the one third-party hit across 292 registries and 2,679 items. It is a class bundle at
  `h-8.5 rounded-lg bg-muted` that would be overridden on every value — and overriding a class bundle is worse than
  composing `toggle-group`, which is a primitive rather than a look.

## One thing that looks like drift and is not

- **Icons.** The registry components import `HugeiconsIcon` from `@hugeicons/react` directly rather than going through
  `components/icon`. That is what the registry emits for `"iconLibrary": "hugeicons"`, and it is what the `no-lucide`
  rule asks for. `Icon` is the house wrapper for storefront components, not a rule the vendored primitives break.
  Rewriting them would put thirteen files in permanent drift for nothing.

## Third-party registries, and the triage that keeps them out

`https://ui.shadcn.com/r/registries.json` lists 292 registries, 224 of them healthy, and several are close to this
product's shape — `@whiskeyjack` ships a `tab-bar`, a `segmented-control`, a `search-field` and a `notice`, and is
verified free of Radix, Lucide and vaul.

They are still not used, for one reason that applies to nearly all of them: a component from another registry brings
that registry's own `button`, `utils` and hooks, which is a second primitive set beside Luma. `@whiskeyjack`'s
`bottom-drawer` also hand-rolls `createPortal` and a focus trap where UI SDK's dialog already owns focus, ARIA and
scroll-lock — adopting it would be a downgrade wearing a dependency.

The rest of the candidates turned out to be things the core registry already ships: `empty`, `item`, `input-group`,
`button-group`, `card`, `aspect-ratio`, `badge`, `spinner`, `combobox`, `navigation-menu` — and `scroll-fade*`,
`no-scrollbar` and `shimmer`, which are `@utility` rules inside `shadcn/tailwind.css` rather than components at all.

One gap survives triage: **`@cubby-ui/qr-code`**, for the action sheet's install tiles. It is the only third-party
registry `components.json` is configured for.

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

A length the registry writes in rem is written in `--spacing` here (`dialog`, `drawer`, `sheet`, `sidebar`): an iPhone's
root is 17px, and only the spacing unit takes that back. `stylesheet.test.ts` holds it.
