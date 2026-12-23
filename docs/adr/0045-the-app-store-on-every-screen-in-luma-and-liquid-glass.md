---
title: The App Store on every screen, in Luma and Liquid Glass
status: accepted
date: 2026-10-19
decision:
  AltShelf looks like `apps.apple.com` on a desktop and like the App Store app on an iPhone and an iPad. CSS alone
  chooses the chrome, from size and pointer. Geometry is shadcn Luma's; glass is the floating control layer and content
  stays solid. The redesign spec is the contract.
spec: docs/specs/2026-09-02-altshelf-design.md#20-the-app-store-faithfully
---

## Context

ADR 0042 made `apps.apple.com`'s scale the theme at every width. On a desktop that is right. On a phone it gives the
website's phone chrome, a bar with a hamburger, which reads as a website and not as the App Store people know.

The redesign spec, `docs/specs/2026-10-19-redesign-design.md`, was approved on 2026-10-19. A working prototype of it was
approved on 2026-12-23, and settled what the boards had left open.

## Decision

- Three device classes, `phone:`, `tablet:` and `desktop:`, are Tailwind custom variants (redesign §4.1). All three
  chromes are in the HTML and media queries show one.
- Materials are utilities: `material-glass` for the floating control layer, `material-glass-thick` for a surface with
  words to read, `material-clear` on artwork, `material-tinted` for the primary action (redesign §4.2).
- The dark page is black under the iPhone and iPad chromes and `oklch(0.1957 0 0)` under the desktop's.
- The type roles are iOS's under the iPhone and iPad chromes and §20.4's under the desktop's, except four settled by the
  approval: the large title 28/34, a section title 20/26, body 15/22 and a subtitle 13/17.
- Colour that belongs to a page or a header reaches both edges of the screen at every width. Content keeps to its
  measure, and a shelf scrolls to the screen's edge.

## Consequences

- This amends ADR 0042 for the phone chrome, the sidebar on tablets, the one dark ground and the type roles. The rest of
  ADR 0042 stands.
- ADR 0042 says `3xl` is `2xl` and `4xl` is the pill. That was already stale: `3xl` is 28 px, the corner of a menu, and
  `4xl` is 32 px, the corner of a card or a dialog. The pill is `rounded-full`.
- Glass has rules a component can break without looking broken in a test: overlays live in the top layer, no glass sits
  inside glass, and opacity is never animated on glass. An end-to-end audit holds them.
- Playwright's WebKit does not paint `backdrop-filter`, so glass is judged in Safari on a device or a simulator.
