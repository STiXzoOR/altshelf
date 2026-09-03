---
title: Pixel parity with the Astro site before it retires
status: superseded by 0035
date: 2026-09-02
decision:
  The React storefront must match the current Astro site at every breakpoint, proven by screenshots, before the Astro
  site is retired. Milestone 4 is that gate.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
superseded-by: 0035
---

## Context

The user’s instruction was "pixel perfect just like we did with this repo". The Astro site is the product of a long
design pass, and a rewrite that quietly loses a few pixels loses that work.

## Decision

The React storefront must match the current Astro site at every breakpoint, proven by screenshots, before the Astro site
is retired. Milestone 4 is that gate.

## Consequences

Milestone 4 cannot close on a subjective judgement: screenshots at eight widths in both schemes must differ by under
half a per cent of pixels, and every remaining difference must be explained in the pull request. The method is written
down in `docs/patterns/storefront-review.md`.
