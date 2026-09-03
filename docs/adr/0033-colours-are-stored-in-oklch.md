---
title: Colours are stored in OKLCH, and a round-trip test keeps the conversion honest
status: accepted
date: 2026-09-03
decision:
  Every colour token in `packages/ui/src/styles/globals.css` is written in `oklch()`, converted from the M8 measurements
  by culori. A test asserts every token round-trips to the same 8-bit sRGB value it was measured as, so the conversion
  cannot drift the parity screens.
spec: docs/specs/2026-09-02-altshelf-design.md#83-tokens
---

## Context

§8.3 was written to say the token values are the M8 measurements "verbatim, in the units they were measured in, not
converted to oklch". The reasoning was parity: milestone 4's gate compares the React site against the Astro site at 0.5
% of pixels, and changing colour notation seemed like an unforced risk to take during exactly the milestone that gate
protects.

That reasoning was wrong, and it was wrong in a checkable way.

The gate compares **rendered screenshots**, not stylesheet text. Notation is irrelevant to it; only the pixels the
browser paints matter. So the real question is narrow and empirical: does converting `rgba(60, 60, 67, 0.6)` to
`oklch()` and back land on the same 8-bit sRGB triple?

It does. All thirty-two measured colours — both schemes, both the `@media (min-width: 1000px)` overrides, every alpha
variant, the two materials and both key colours — round-trip exactly, and they do so even at three decimal places:

```
precision 3: 32/32 round-trip exactly
precision 4: 32/32 round-trip exactly
precision 5: 32/32 round-trip exactly
```

Two things surfaced while measuring that are worth keeping.

The iOS greys are not neutral. `rgba(60, 60, 67)` converts to `oklch(0.3588 0.01198 285.78)` — hue 286, which is zinc's
hue, not grey's. That independently confirms the preset's `baseColor: zinc` (§8.1) is the closer base for this palette
than `neutral` would have been, which had been argued on appearance alone.

OKLCH can express colours outside sRGB, which means the dark key colour's true display-p3 origin — AltStore's
`GradientTop` at r111 g180 b159 — is now representable. It is deliberately **not** used. A wide-gamut value would paint
more saturated than its sRGB equivalent on a P3 display and would fail the round-trip test. ADR 0031 records that
choice.

## Decision

Colour tokens are stored as `oklch(L C H)` or `oklch(L C H / alpha)`, at four decimal places for lightness, five for
chroma and two for hue — one step past the precision that already proved lossless, so the margin is not notation-tight.

Conversion is culori's, never hand-written: §0's "nothing hand-rolled" rule already names culori for colour spaces, and
a transcribed OKLab matrix is exactly the sort of quietly-wrong code that rule exists to prevent.

The conversion is guarded by a test, not by care. `packages/ui/__tests__/styles/oklch-round-trip.test.ts` holds the
measured sRGB value for every token and asserts each one converts back to the identical 8-bit triple. The measured
values live in the test, which makes it the record of what was measured and the check that the stylesheet still says so.

## Consequences

The palette gains what OKLCH is for. A tint can be lightened or darkened by moving one number without shifting hue,
which is what `readableTint` does to publisher colours; the alpha ladders — `--muted-foreground/50`, `--secondary/80` —
compose predictably; and a future accent can be picked at a matched lightness rather than by eye.

The stylesheet is less readable to someone who thinks in hex. That is what the round-trip test's table of measured
values is for: it names every token beside the sRGB colour it came from, so the provenance is one file away.

§8.3's "not converted to oklch" clause is removed rather than amended, and the deferral recorded against milestone 7 in
the milestone 4 plan is dropped — there is nothing left to defer.

If a future token is added by hand and does not round-trip, the test fails and names it. That is the intended failure
mode: the guard is on the invariant, not on anyone remembering this record exists.
