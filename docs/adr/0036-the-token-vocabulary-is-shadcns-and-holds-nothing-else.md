---
title: The token vocabulary is shadcn's and holds nothing else
status: accepted
date: 2026-09-03
decision:
  `packages/ui/src/styles/globals.css` declares the thirty-two names shadcn's own theme declares, less the five
  `--chart-*`, plus `--radius` and two font families. The seven names of our own that used to live beside them —
  `--footer`, `--ribbon`, `--material`, `--tint`, `--on-tint`, `--sheet-wide` and the two type scales behind the
  `t-*` utilities — are removed, each mapped onto a Tailwind or shadcn name that already meant the same thing.
spec: docs/specs/2026-09-02-altshelf-design.md#83-tokens
supersedes: 0034
---

## Context

ADR 0035 dropped the pixel gate and made the App Store's design language, built in shadcn and Tailwind, the target. The
stylesheet did not follow it all the way. It still carried seven names that existed to hold a measured value, and each
one made a framework word mean something local:

- `--footer` (#f2f2f2 / #323232) is `--muted` (#f2f2f7 / #2c2c2e) to five thousandths of a channel.
- `--ribbon` is a secondary text colour, which is what `--muted-foreground` is for.
- `--material` is a translucent bar, which in Tailwind is `bg-background/80` with `backdrop-blur-xl`.
- `--sheet-wide` is one max-width, which is a `max-w-*` step.
- `--tint` and `--on-tint` are the publisher's brand colour, painted per row.
- The `--fs-*` / `--lh-*` / `--fw-*` triple and the twenty-one `t-*` utilities are the iOS Dynamic Type scale and the
  apps.apple.com scale, switched at 1000px.

The type scale is the one that looked load-bearing. It is not. Every Tailwind size is expressed in `rem`, and
`html { font: -apple-system-body }` makes the root font follow the reader's chosen text size — so `text-sm` already
scales with Dynamic Type, for the same reason `calc(15 * var(--u))` did. What the bespoke scale actually bought was the
exact iOS numbers and the desktop remap, which is tracing, which ADR 0035 withdrew.

`--tint` was the last one with a real argument: a per-app colour genuinely cannot resolve in `:root`. But painting a
publisher's arbitrary hex meant carrying `readableTint`, which walked lightness in OKLCH until the colour reached AA
against each ground — a runtime contrast computation, per row, per scheme, to make an untrusted colour safe to read. The
maintainer's instruction was direct: there is `--accent` and there is `--primary`.

## Decision

The stylesheet declares shadcn's names and nothing else. The mapping:

| Removed          | Becomes                                                      |
| ---------------- | ------------------------------------------------------------ |
| `--footer`       | `bg-muted`                                                   |
| `--ribbon`       | `text-muted-foreground`                                      |
| `--material`     | `bg-background/80 supports-backdrop-filter:backdrop-blur-xl` |
| `--sheet-wide`   | a `max-w-*` step                                             |
| `--tint`         | `bg-card` for a row's ground, `--primary` for its control    |
| `--on-tint`      | `--primary-foreground`                                       |
| `--fs-*`/`t-*`   | `text-*`, `leading-*`, `font-*`                              |
| `--shadow-*`     | Tailwind's own shadow scale                                  |
| `--ease-*`       | `ease-out`                                                   |
| `--breakpoint-*` | Tailwind's own: 640, 768, 1024, 1280, 1536                   |

Two font families stay in `@theme`, which is Tailwind's own extension point for exactly that: `--font-sans` for the
system face and `--font-wordmark` for Chakra Petch. `--radius` stays, with shadcn's `calc()` derivation unmodified.
Colour values stay the measurements, in `oklch()` — ADR 0033 is untouched, and the colours are still ours.

The breakpoints move with it. `lg` is Tailwind's 1024px rather than a bespoke 1000px, which is also where
`docs/patterns/storefront-review.md` already drew the line between the tablet and desktop interfaces.

`apps/web/__tests__/conventions/stylesheet.test.ts` asserts the set of declared names exactly, that `@theme` adds only
the two families, and that the file declares no `@utility` at all. A new name is not forbidden by that test — it is made
deliberate by it.

## Consequences

`readableTint` and `normalizeTint` leave `packages/ui` entirely, and with them the only reason that package depended on
`culori`. `@altshelf/core/colors` still exports `readableTint` for consumers of the feed format, where a client that
does paint publisher colour still needs it; nothing in AltShelf's own interface calls it.

App rows lose the publisher's colour. A phone row is `bg-card` — the grouped-surface token — rather than a wash of the
developer's brand, and every Get pill is the key colour. The storefront reads as one product rather than as a hundred
publishers' colours in a list, and contrast is decided once by the theme instead of per row at runtime. This is a
visible design change and the strongest single reason someone might want the decision back.

A contributor who knows shadcn now reads a component correctly without reading the stylesheet first, which is the whole
return on this. `DESIGN.md`'s typography section is generated from Tailwind's scale rather than from two hand-written
ones, and `packages/ui/__tests__/styles/type-scale.test.ts` — 26 assertions pinning a scale that no longer exists — is
deleted rather than rewritten.

## Amended

- **2026-12-24:** `--warning` and `--warning-tint` join the names. shadcn has one for what destroys and none for what
  only warns, and the approved design says Mature, Tweaked build and Needs a jailbreak in amber. Beta, AltStore PAL only
  and Patreon are facts, and stay on `--muted`. On a publisher's colour every label stays translucent white.
- **2026-12-24:** `--scrim` joins them, the colour behind every overlay. shadcn types it out in each component, and the
  approved design gives it a value for each scheme: black at 32 % in light and at 55 % in dark.
