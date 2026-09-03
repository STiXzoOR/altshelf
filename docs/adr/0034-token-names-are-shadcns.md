---
title: The token names are shadcn's, and the iOS semantic set is retired
status: superseded by 0036
date: 2026-09-03
decision:
  The iOS semantic token names — `--page`, `--label`, `--label-2`, `--surface`, `--fill`, `--separator`, `--key` and the
  rest — are replaced by the shadcn names that mean the same thing, so registry components read the tokens they already
  expect. Values are unchanged.
spec: docs/specs/2026-09-02-altshelf-design.md#83-tokens
superseded-by: 0036
---

## Context

§8.3's first draft carried the M8 token names into `@altshelf/ui` unchanged, and §8.5 half-noticed the problem: it asked
for `DESIGN.md`'s colour frontmatter to list "the iOS semantic set **with the shadcn names they map to**". If a mapping
has to be written down for the design document, the mapping exists — and keeping both halves of it in the stylesheet
means every shadcn component arrives reading tokens nothing declares.

That is the actual cost. `Item` styles itself with `hover:bg-muted`, `Dialog` with `bg-popover`, `Sidebar` with
`bg-sidebar` and `text-sidebar-foreground`, `Input` with `border-input`, `Button` with `bg-primary` and
`text-primary-foreground`. With an iOS-named palette, none of those resolve, and every one of the thirty-one installed
primitives needs its classes rewritten by hand to point at `--label-2` instead of `--muted-foreground`. That is a
parallel vocabulary maintained forever, a `pnpm ui:diff` that can never be clean, and thirty-one chances to get a
translation wrong.

Renaming is also free for the thing that constrains this milestone. Parity compares rendered pixels, and a token's name
is not painted.

## Decision

shadcn's names are the only vocabulary. `--page` becomes `--background`, `--label` `--foreground`, `--label-2`
`--muted-foreground`, `--surface` `--card`, `--surface-2` `--muted`, `--fill` `--secondary`, `--separator` `--border`,
`--key` `--primary`, `--red` `--destructive`; `--sidebar` and `--sidebar-selected` already matched shadcn's `--sidebar`
and `--sidebar-accent`.

Four names disappear entirely, because they were one colour at different alphas and Tailwind expresses that directly:
`--label-3` is `--muted-foreground/50` (0.6 × 0.5 = 0.3), `--label-4` is `--muted-foreground/30` (0.6 × 0.3 = 0.18), and
`--fill-2` is `--secondary/80` (0.2 × 0.8 = 0.16). The third also lands in `--accent`, because that is the token shadcn
components read for a hover ground.

Two more dissolved once the Astro stylesheet was actually read rather than assumed about. `--label-divider` is used in
exactly two places — the desktop search field's border and the sidebar's right edge — which is what `--input` and
`--sidebar-border` already mean. `--key` becomes `--ring` as well as `--primary`, because
`*:focus-visible { outline: 2px solid var(--key) }` means the focus ring was always the key colour. An earlier draft of
§8.3 claimed `--label-divider` could not map because "`--input` means the input border"; that was right about the
meaning and wrong about the conclusion.

Four tokens are kept. `--tint` and `--on-tint` carry a per-app colour that arrives from a feed and is set inline per
row: data, not theme, and never resolvable in `:root`. `--material` is the nav-bar and tab-bar blur material, which
shadcn has no concept of. `--footer` and `--ribbon` are an ordinary surface and an ordinary text colour whose measured
values match no remaining slot — `--card`, `--popover`, `--muted`, `--secondary`, `--accent` and `--sidebar` are all
spoken for — and folding either into a near neighbour would change pixels.

The `t-*` type utilities stay too, but they are not colours: the iOS Dynamic Type scale built on
`font: -apple-system-body` has no expression in shadcn's `text-sm` / `text-base` scale.

## Consequences

The thirty-one primitives install and work without a single class rewritten, and `pnpm ui:diff` reports only drift we
chose.

A contributor reading `globals.css` sees shadcn's vocabulary, which is the one documented at ui.shadcn.com and the one
every agent already knows. The iOS provenance is not lost: every token carries the sRGB colour it was measured as in a
trailing comment, and `apps/web/__tests__/conventions/token-oklch.test.ts` holds the full measured table.

What this does not fix is that the measured palette and a blanket AA requirement are incompatible — three of Apple's
values fall short of 4.5:1. That is a separate finding, recorded in §8.3 and enforced by `token-contrast.test.ts`, which
holds those three to a documented 3:1 floor and asserts that `prefers-contrast: more` lifts the secondary label to AA.
