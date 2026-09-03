---
title: The App Store is the target, built in shadcn and Tailwind, and the pixel gate is dropped
status: accepted
date: 2026-09-03
decision:
  AltShelf's interface is the App Store's design language implemented natively in shadcn and Tailwind, at phone, tablet
  and desktop sizes. The Astro site is the reference for content, layout and behaviour, and is no longer traced for
  pixel values. ADR 0026's parity gate is withdrawn, along with §15's screenshot threshold and the milestone's parity
  harness.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
supersedes: 0026
---

## Context

ADR 0026 required the React storefront to match the Astro site to under half a per cent of pixels, at eight widths in
two schemes, before the Astro site could retire. That was a reasonable instinct — a rewrite that quietly loses half its
design is a real failure mode, and a screenshot diff catches it.

The cost only became visible once components started landing. To hold pixels, every measured value had to survive
verbatim, and the measured values are not on any scale:

- The Astro stylesheet uses **twelve distinct pixel radii** — 3, 4, 6, 7, 9, 10, 12, 14, 16, 17, 20 and 24. §8.3 had
  already responded by declaring five bespoke steps and calling them the scale, which covered four of the twelve and
  included a 5px step the reference never uses.
- Control heights were 30px with a 76px floor, against shadcn's 32px `sm`.
- Six one-off `box-shadow` values, none of them a token.

Each of those, held for parity, makes `rounded-lg`, `size="sm"` and `shadow-sm` mean something different in this
repository from every other place shadcn is used. A contributor who knows shadcn would be wrong here, and the radius
scale was on its way to becoming a lookup table with one entry per component.

There is also a second-order problem. The Astro site is itself an interpretation of the App Store, made by one person
under different constraints. Tracing it makes AltShelf a copy of a copy, and inherits its approximations along with its
decisions.

## Decision

Build the App Store's design language directly, in shadcn and Tailwind.

- Radii come from shadcn's `--radius` derivation as the Luma preset ships it. Control heights are the button's own
  sizes. Spacing is Tailwind's scale. Shadows are `--shadow-*`.
- The App Store is three interfaces and not one that shrinks: tinted full-bleed rows and a bottom tab bar on phones, the
  same anatomy in a wider column on tablets, and the apps.apple.com lockup with a sidebar from 1024px. All three are
  built.
- Primitives stay shadcn's. Behaviour comes from Base UI underneath them, never from a hand-written keyboard handler.
- **Colour is the exception.** Token values remain the measurements, in `oklch()`. A framework default cannot supply a
  brand, and the AltStore teal and the iOS greys are what make this read as part of the ecosystem.

§15's pixel threshold is replaced by a review contract: every component has a story in both schemes at all three sizes
with no axe violations, and the Playwright matrix asserts structure — no horizontal overflow, correct reading order, the
right content at each breakpoint. `docs/patterns/storefront-review.md` is the checklist.

## Consequences

The Astro site retires when milestone 4's screens are complete and reviewed, rather than when a screenshot diff passes.
It remains the reference for content, layout and behaviour throughout, which is what it is actually good for.

Milestone 4 loses its parity harness and the two tasks that ran it. It gains nothing in scope: the same screens and the
same components, built against a different reference.

Some screens will not look like the Astro site. A corner drawn at 20px there is 10px here, a pill is 32px rather than
30, and the app row's geometry is Tailwind's rather than traced. That is the scale doing its job, and it is no longer a
defect to be explained in a pull request.

The risk this accepts is the one ADR 0026 was guarding against: a screen could quietly lose a piece of design during the
rewrite and no automated check would notice. The story-per-component review at three sizes is what stands in its place,
and it is weaker. It is also the only honest option once the values themselves are allowed to differ, because a
threshold nothing can pass is not a gate.
