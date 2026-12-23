---
title: The key colour is AltStore's teal, not iOS system blue
status: accepted
date: 2026-09-03
decision:
  `--primary` is AltStore's web teal in light — `oklch(0.5 0.08883 198.88)`, `#007276`, four steps of lightness under
  the site's own `#0f7e82` since milestone 4c (two since 4b's Task 41), so that the App Store's 6 % pill reaches AA on
  the App Store's page ground — and
  `#6fb49f` in dark, taken from AltStore's own brand, replacing the
  `#007aff` / `#0a84ff` iOS system blue the Astro site uses. Parity is measured with the key colour normalised
  on both sides.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

The Astro site is one publisher's storefront, and it used Apple's system blue because it was imitating the App Store.
AltShelf is a hub over every public AltStore-format source, and the question of what colour it should be had never been
asked — §8.5 said only "the AltShelf key colour" and left the value blank.

Milestone 4 forced the question, because the token port has to write a value.

### Where the value comes from

AltStore's brand is teal, and two independent sources agree on it.

The app's asset catalog, `rileytestut/AltStore`:

| Asset            | Light appearance                      | Dark appearance |
| ---------------- | ------------------------------------- | --------------- |
| `GradientTop`    | display-p3 r111 g180 b159 — `#6fb49f` | `#018084`       |
| `GradientBottom` | `#018084`                             | `#025267`       |

The website, `altstore.io`, whose stylesheet uses `#0f7e82` in 39 places, `#025267` in 15, and the gradient
`linear-gradient(315deg, #025267, #0f7e82 50%)` five times over. Its teal is the app's `#018084` rounded by a hair.

So the light key colour is the ecosystem's primary teal, `#0f7e82`, and the dark key colour is AltStore's own
`GradientTop` light value, `#6fb49f` — a colour already in the brand rather than one invented to be lighter.

`#ec008c` was **not** taken. It is `ClipPrimary`, the colour of AltStore Clip, which is a different product.

### What the measurements say

Contrast against the three grounds the design actually uses, `#ffffff`, the phone dark `#000000` and the desktop dark
`#1f1f1f`:

| Candidate                    | on `#ffffff`  | on `#000000` | on `#1f1f1f` |
| ---------------------------- | ------------- | ------------ | ------------ |
| `#0f7e82` AltStore web teal  | **4.85 AA**   | 4.33         | 3.40         |
| `#6fb49f` AltStore sea green | 2.41          | **8.71 AA**  | **6.83 AA**  |
| `#007aff` outgoing iOS blue  | 4.02 AA-large | 5.23         | 4.10         |
| `#0a84ff` outgoing, dark     | 3.65 AA-large | 5.76         | 4.52         |

The pair passes AA on its own ground in both schemes, which the outgoing pair did not: `#007aff` on white reached only
AA-large. The change improves light-mode accessibility rather than trading it away for brand.

`#18c4c9` was considered — it is the mid teal from `probably.ninja/altpublisher`, an AltStore publishing tool in the
same colour family, and it measures highest of the candidates at 9.78 on black. It was not taken because it reads as
neon beside a restrained iOS palette, where `#6fb49f` is both softer and authentically AltStore.

### The parity problem this creates

The key colour is on the Get pill, links, the tab bar's current state, the sidebar icons and every sheet action — which
is to say on all six of §15's parity-gated screens. Changing it fails a 0.5 % pixel gate by construction, everywhere at
once.

Three ways out were weighed. Keeping the blue for single-source mode and using teal only on the hub is defensible — a
publisher's storefront arguably should carry the publisher's colour — but it leaves AltShelf with two key colours and
the token with two meanings. Recolouring the Astro site so the comparison is like-for-like is honest, but it means a
commit in a second repository that milestone 7 retires anyway, and it changes STiX's live site today for the convenience
of a test.

## Decision

The key colour is AltStore's teal everywhere, and the parity harness normalises it.

Before each Astro screenshot the harness injects one rule and prints it in the report:

```css
:root {
  --tint-readable: #0f7e82;
  --tint-readable-dark: #6fb49f;
  --tint: #0f7e82;
}
```

Nothing else is injected. Layout, type, spacing, radii, shadows and geometry — everything the gate exists to catch —
stay compared at 0.5 %. Only the difference we chose on purpose is taken out of the measurement, and the report says so
in the open rather than burying it in an accepted delta.

`#6fb49f` is the sRGB equivalent of a display-p3 value, and stays so. OKLCH can express the true display-p3 colour (ADR
0033), but doing that would render more saturated than the sRGB one on a wide-gamut display and break the round-trip
test that keeps the palette honest. The display-p3 components — r111 g180 b159 — are recorded above so the original is
not lost.

## Consequences

The per-app `--tint` fallback moves from `#007aff` to `#0f7e82` as well, so an app whose feed carries no `tintColor`
reads as AltShelf rather than as Apple. A feed that does carry one still wins, through `readableTint`.

AltShelf now uses another project's brand colour, and there is no statement anywhere in the repository that the two are
unaffiliated. That is worth having before the repository goes public and is recorded against milestone 5, where §9's
`/about` page lives.

The AltStore gradient `linear-gradient(315deg, #025267, #0f7e82 50%)` is available for brand surfaces and is recorded as
an input to milestone 7's identity pass, alongside `probably.ninja/altpublisher` as a reference. §8.5's anti-patterns
still forbid a gradient on every surface; one brand surface is not every surface.

Both values are stored in OKLCH, per ADR 0033: `oklch(0.5400 0.08883 198.88)` light and `oklch(0.7179 0.07698 172.68)`
dark.

Amended on 2026-12-23 with the redesign (ADR 0045, redesign §4.2): the same two colours, at `oklch(0.48 0.0855 198.88)`,
`#006c70`, in light and `oklch(0.7579 0.082 172.68)`, `#77c2ab`, in dark, with near-black words on the dark one.
