---
title: The App Store is measured and built page by page
status: accepted
date: 2026-09-04
decision:
  Milestone 4b rebuilds the hub and every storefront page to the App Store's own anatomy, measured from
  `apps.apple.com` at phone, tablet and desktop widths in both schemes and mapped onto Tailwind's and shadcn's steps.
  Spec §19 is the contract: the type roles, the geometry, the components, the section order of every page, the reads,
  the states and the review that closes it.
spec: docs/specs/2026-09-02-altshelf-design.md#19-the-app-store-layout
---

## Context

ADR 0035 made the App Store's design language the target and the Astro site the reference for content, layout and
behaviour. Milestone 4 built the storefront's components against that, milestone 5 the hub's pages, and both passed
their gates: stories in both schemes, no axe violations, the structural matrix green at eight widths.

What the gates do not measure is whether the result reads as the App Store. On 2026-09-04 the user put the hub beside
`apps.apple.com` and the old Astro site and said it did not: a plain title over two shelves of icon-and-name rows, a
directory that read as a table, a source page with no hero, an app page with no What's New and no Information. Every
piece was individually correct and the whole was thin. Milestone 4's Task 39, the visual review at three sizes, had
never been done.

There were three ways to close the gap. Restyle the existing pieces in place, which leaves the composition thin. Build
generic layout primitives in `packages/ui` and rebuild pages on them, which puts storefront knowledge into the package
ADR 0037 keeps it out of. Or measure the target directly, page by page, and build the anatomy on the primitives that
already exist.

## Decision

The third. On 2026-09-04 `apps.apple.com` was captured at 390, 834 and 1440 px in both schemes — the product page, Top
Charts, a developer page, a Today story and the front — with every heading, artwork, lockup and definition list measured
from the live DOM. Spec §19 records those measurements beside the Tailwind step that stands in for each, so a reviewer
can see how far the step is from the pixel and the pixel is never written into a component.

- The three interfaces of `docs/patterns/storefront-review.md` are kept, including the tablet's phone anatomy, even
  though `apps.apple.com` keeps its sidebar to about 735 px: an iPad is a tab bar.
- Eight components are added and nine reworked, all in `apps/web/components/storefront/` (ADR 0037), all on the shadcn
  primitives already in `packages/ui`. No primitive is added to the package.
- Every page's section order is fixed in §19.7. The home becomes a front: featured cards, lockup columns, top sources,
  category shelves, news, categories and numbers. The Apps tab is never empty. The app page carries the hero, ribbon,
  screenshots, description, What's New, Available from, privacy, Information and More from the source.
- Five catalogue reads are added under the existing `catalog` tag. No page gains a dynamic read.
- Publisher colour returns as a token pair for the hero, the feature card and the news card (ADR 0040).
- The DESIGN.md sections milestone 4 left to the design pass — Typography, Layout, Elevation and Motion — are written
  from §19's tables, so the published design document finally says what the code does.
- The pass closes with every page captured at the three sizes in both schemes beside the App Store captures, and the
  plan records what differs and why. That is the review Task 39 owed.

It is milestone 4's second plan document, `4b`, the way milestone 1 has `1a` and `1b`: the storefront milestone's
acceptance included "DESIGN.md complete" and the review pass, and this is what completes them.

## Consequences

The Astro site stops being the layout reference; it stays the reference for what content a page carries, since it
carries the same feeds. Some screens will differ from it more than before, because the App Store itself does.

The review contract grows teeth it did not have: §19.10 puts the hero, the ribbon and the section order into the
end-to-end matrix, and the closing capture is a step in the plan rather than a wish. It is still a human judgement at
the end, and it is still weaker than a pixel gate; §0's Fidelity row explains why a pixel gate is not coming back.

Measured values will drift as Apple redesigns. The table in §19 carries the date it was measured, and a later pass
measures again rather than editing numbers from memory.
