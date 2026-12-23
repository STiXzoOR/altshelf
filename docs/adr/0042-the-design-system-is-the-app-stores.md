---
title: The design system is the App Store's, in AltStore's palette
status: accepted
date: 2026-09-05
decision:
  The token stylesheet takes `apps.apple.com`'s own scale — its six breakpoints, its six radii, its two shadows, its ten
  type roles, its grounds, label alphas, dividers and materials — as Tailwind theme tokens and role utilities, and every
  storefront component is rebuilt to the App Store's DOM on them. The key colour and the publisher pair stay AltStore's.
  Spec §20 is the contract.
spec: docs/specs/2026-09-02-altshelf-design.md#20-the-app-store-faithfully
---

## Context

ADR 0041 measured `apps.apple.com` and mapped each measurement onto the nearest Tailwind or shadcn step, on the
principle in `docs/patterns/storefront-review.md` that a scale with one exception per component is a lookup table.
Milestone 4b shipped that, and three review passes tightened it. On 2026-09-05 the user put the result beside the App
Store again and said it was still not the App Store: "clone the entire apps.apple.com … to every pixel", "do not build
upon the current components unless necessary", "use the devtools to look into css and source code to have a faithful
clone … while still using tailwind, shadcn and altstore's palette".

The gap was structural. Tailwind's `lg` is 1024 and the App Store's sidebar appears at 484; shadcn's radii derive from
one number and the App Store has five; `text-sm` is 14 px and the App Store's body is 13 on 16; the shelf snapped whole
cards where the App Store fades and paddles them; cards lifted where the App Store's darken. Each mapping was defensible
alone, and together they read as a site in the App Store's style rather than the App Store.

There were three ways forward. Keep mapping and accept the residue, which the user has rejected three times. Write the
App Store's pixels into components as arbitrary values, which is the lookup table the pattern warns of, and which would
leave `DESIGN.md` unable to describe the system. Or make the App Store's scale the theme — declare its values once as
Tailwind tokens under Tailwind's names, so that a component still says `rounded-lg`, `lg:`, `shadow-sm` and
`text-title-3`, and those names now mean what they mean on `apps.apple.com`.

## Decision

The third. `packages/ui/src/styles/globals.css` declares:

- `--breakpoint-sm/md/lg/xl/2xl/3xl` as 484, 740, 1000, 1260, 1580 and 1940 px. A tablet at 834 shows the sidebar, as
  `apps.apple.com` does; below 484 the chrome is the iPhone App Store's.
- `--radius-xs/sm/md/lg/xl/2xl` as 4, 6, 9, 12, 17 and 24 px — the six corners the App Store draws — no longer derived
  from `--radius`; `3xl` is `2xl` and `4xl` is the pill, so a registry component keeps its shape.
- `--shadow-sm` and `--shadow-md` as the App Store's two, the same in both schemes.
- The grounds, label alphas, dividers, sidebar ground and selected state, footer ground and card ground from the App
  Store's `:root`, in oklch, under shadcn's names, so every primitive picks them up — and one name of our own beside the
  footer's, `--ribbon-foreground`, for the figures in a product page's ribbon, which the App Store sets in its
  `systemGray3` from the opposite scheme (#48484a on the light page, #c7c7cc on the dark), a colour no shadcn name is.
- Eleven `@utility text-<role>` role utilities carrying the App Store's size and line height at every width. The first
  cut gave them iOS's sizes below `sm` and the phone the iPhone App Store's chrome; the website uses one scale and its
  own 44px bar with a hamburger and the wordmark, and Task 31 of the milestone plan measured it at 390 and made the
  phone the website (spec §20.5).

The key colour stays ADR 0031's; the publisher pair stays ADR 0040's. Every storefront component is rebuilt to the App
Store's anatomy on those tokens; the old components are not extended. `DESIGN.md` is regenerated from the stylesheet as
before, and now describes the App Store's system with AltStore's colour in it.

## Consequences

- `docs/patterns/storefront-review.md`'s rule inverts: the token _is_ the App Store's value, so reaching for the token
  and reaching for the measurement are the same act. The pattern is amended.
- Every existing `sm:`, `md:` and `lg:` in the codebase moves by up to 156 px. Milestone 4c re-reads each.
- The end-to-end layout matrix asserts the sidebar from 484 rather than 1024.
- Anyone building on `brand.css` from `altshelf.app/design.md` gets the App Store's scale, which is the point.
- SF Pro itself is not loaded; the system stack gives it on Apple devices. Apple's web font is licensed to Apple.
- Amended by ADR 0045 (2026-10-19): the phone chrome, the sidebar on tablets, the one dark ground and the type roles.
  Its sentence on `3xl` and `4xl` is corrected there.
