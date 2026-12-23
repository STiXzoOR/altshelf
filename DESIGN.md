---
version: alpha
name: AltShelf
description: An App Store-style hub over every public AltStore source. Generated from packages/ui globals.css.
omitted:
  - section: components
    reason: Component anatomy and its token references land with the storefront in milestone 4.
colors:
  background: oklch(0.9707 0.0027 286.35)
  foreground: oklch(0 0 0 / 0.88)
  card: oklch(1 0 0)
  card-foreground: oklch(0 0 0 / 0.88)
  popover: oklch(1 0 0)
  popover-foreground: oklch(0 0 0 / 0.88)
  primary: oklch(0.5 0.08883 198.88)
  primary-foreground: oklch(1 0 0)
  secondary: oklch(0 0 0 / 0.1)
  secondary-foreground: oklch(0 0 0 / 0.88)
  muted: oklch(0 0 0 / 0.05)
  muted-foreground: oklch(0 0 0 / 0.56)
  accent: oklch(0 0 0 / 0.05)
  accent-foreground: oklch(0 0 0 / 0.88)
  destructive: oklch(0.6542 0.2321 28.66)
  border: oklch(0 0 0 / 0.15)
  input: oklch(0 0 0 / 0.15)
  ring: oklch(0.5 0.08883 198.88)
  tint: oklch(0.5 0.08883 198.88)
  tint-foreground: oklch(1 0 0)
typography:
  sans:
    fontFamily: system-ui, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif
  wordmark:
    fontFamily: "'Chakra Petch', system-ui, sans-serif"
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '6': 24px
  '8': 32px
rounded:
  xs: 4px
  sm: 6px
  md: 9px
  lg: 12px
  xl: 17px
  2xl: 24px
  3xl: 28px
  4xl: 32px
  5xl: 38px
---

# AltShelf

The design system. Read this before touching any interface.

The token frontmatter above is **generated** from `packages/ui/src/styles/globals.css` by
`packages/ui/scripts/design-md.ts`. Never edit it by hand: change the stylesheet and run `pnpm design:sync`. A test
fails if the committed frontmatter differs from what the generator produces, so the document and the code cannot
disagree.

This file is published at `https://altshelf.app/design.md`, beside `https://altshelf.app/brand.css` — the same tokens as
a plain stylesheet, in both schemes. Anyone building something on-brand can load those two URLs without reading this
repository.

**Status: complete.** Every section below is written. The measurements come from the App Store itself — `apps.apple.com`
captured on 2026-09-04 at 390, 834 and 1440 px in both schemes — and each is mapped onto a Tailwind or shadcn step, with
the measured pixel beside it so a reader can see how far the step is from it. Spec §19 is the contract these sections
restate; the values in it are never written into a component as pixels.

## Overview

AltShelf is the App Store on a desktop and AltStore on a phone. On a wide screen it is a sidebar, a hero and shelves of
cards; on a narrow one it is a tab bar, full-bleed artwork and sheets that rise from the bottom edge. The same component
renders both — the shell changes, the content does not.

The surface language is Luma's: round, spacious, quiet. Corners are generous, borders are hairlines, and the page is
mostly one flat ground with content resting on it rather than a stack of floating panels. There is exactly one accent
colour in the interface, and it is used for the thing you are meant to press.

A source may carry its own brand — STiX Apps has its own icon and wordmark, and its storefront shows them — but a source
brand decorates a shelf inside AltShelf; it never replaces the shelf. The chrome stays AltShelf's so that moving between
sources feels like moving between rooms in one building. A publisher's colour is painted in exactly one kind of place:
the hero that is about that publisher, or that publisher's app, and the cards that carry their artwork.

## Colors

Tokens are declared as `:root` and `.dark` pairs in `packages/ui/src/styles/globals.css` and nowhere else. The
frontmatter carries the light scheme, because the format has no theme modes; the dark values live in the table below and
in `brand.css`. Every value is a measurement of iOS or of AltStore, stored in `oklch()` (ADR 0033) with its sRGB value
in the stylesheet's comment; the key colour is AltStore's teal (ADR 0031).

| Token                        | Light                                 | Dark                                 | Means                                               |
| ---------------------------- | ------------------------------------- | ------------------------------------ | --------------------------------------------------- |
| `background`                 | `oklch(0.9707 0.0027 286.35)`         | `oklch(0.1957 0 0)`                  | the page                                            |
| `foreground`                 | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | primary text                                        |
| `card`                       | `oklch(1 0 0)`                        | `oklch(1 0 0 / 0.1)`                 | the grouped surface: rows on a phone, chart cards   |
| `card-foreground`            | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | text on a card                                      |
| `popover`                    | `oklch(1 0 0)`                        | `oklch(0.2891 0 0)`                  | a sheet, a dialog, a popover                        |
| `popover-foreground`         | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | text on one                                         |
| `primary`                    | `oklch(0.5 0.08883 198.88)`           | `oklch(0.7179 0.07698 172.68)`       | the key colour: the Get pill, links, the focus ring |
| `primary-foreground`         | `oklch(1 0 0)`                        | `oklch(0 0 0)`                       | text on the key colour; it inverts in dark          |
| `secondary`                  | `oklch(0 0 0 / 0.1)`                  | `oklch(1 0 0 / 0.1)`                 | the segmented control's track, the search field     |
| `secondary-foreground`       | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | text on it                                          |
| `muted`                      | `oklch(0 0 0 / 0.05)`                 | `oklch(1 0 0 / 0.05)`                | the second surface: the footer, a hover ground      |
| `muted-foreground`           | `oklch(0 0 0 / 0.56)`                 | `oklch(1 0 0 / 0.64)`                | secondary text; alpha lifted to reach AA in light   |
| `accent`                     | `oklch(0 0 0 / 0.05)`                 | `oklch(1 0 0 / 0.05)`                | a selected row, a pressed chip                      |
| `accent-foreground`          | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | text on it                                          |
| `destructive`                | `oklch(0.6542 0.2321 28.66)`          | `oklch(0.6633 0.2236 28.29)`         | iOS red, never the only signal                      |
| `border`                     | `oklch(0 0 0 / 0.15)`                 | `oklch(1 0 0 / 0.1)`                 | the hairline separator                              |
| `input`                      | `oklch(0 0 0 / 0.15)`                 | `oklch(1 0 0 / 0.15)`                | the search field's border                           |
| `ring`                       | `oklch(0.5 0.08883 198.88)`           | `oklch(0.7179 0.07698 172.68)`       | the focus outline, which is the key colour          |
| `sidebar`                    | `oklch(0.3588 0.01198 285.78 / 0.03)` | `oklch(0.943 0.01339 286.14 / 0.03)` | the sidebar's ground                                |
| `sidebar-foreground`         | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | its text                                            |
| `sidebar-primary`            | as `primary`                          | as `primary`                         | its icons                                           |
| `sidebar-primary-foreground` | as `primary-foreground`               | as `primary-foreground`              |                                                     |
| `sidebar-accent`             | `oklch(0.2393 0 0 / 0.07)`            | `oklch(1 0 0 / 0.08)`                | the selected row                                    |
| `sidebar-accent-foreground`  | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                |                                                     |
| `sidebar-border`             | `oklch(0 0 0 / 0.15)`                 | `oklch(1 0 0 / 0.1)`                 | the sidebar's edge                                  |
| `sidebar-ring`               | as `ring`                             | as `ring`                            |                                                     |
| `tint`                       | as `primary`                          | as `primary`                         | a publisher's colour, set per page (ADR 0040)       |
| `tint-foreground`            | as `primary-foreground`               | as `primary-foreground`              | text on it, chosen to reach AA                      |

Rules that hold:

- A colour appears in a component as a token, never as a literal. A literal is a colour that has left the design system:
  it cannot be themed and it will not appear here.
- Dark is not light inverted. `card` rises above `background` in dark and matches it in light, which is why cards need
  no shadow in dark mode. Dark is pure black on a phone, where an OLED panel makes it read as depth, and
  `oklch(0.2393 0 0)` from `lg`, where a field of black on a monitor reads as a hole.
- Every foreground and background pair the interface paints reaches WCAG AA in both schemes, and
  `apps/web/__tests__/conventions/token-contrast.test.ts` holds the pairs. Two measured values are held to 3:1 instead
  and are enumerated there with their reasons; `prefers-contrast: more` lifts the secondary label further.
- **A publisher's colour flows through `--tint` and `--tint-foreground` and nothing else.** The parser stores a feed's
  `tintColor` as canonical oklch; a page calls `tintPair` from `apps/web/lib/tint.ts`, which answers the ground and a
  foreground that reaches AA on it — white, over the tint darkened along L alone until white reads on it — and sets both
  as an inline `style` on the one element that paints them. That element is a hero, a feature card without artwork, or a
  news card. Rows, chips, links and text stay on the theme; the pill is the key colour as words on a tint of itself on
  every page, whatever the publisher chose. The published defaults above are the key colour pair, which is what a page
  with no publisher colour shows. Text on the tint is solid, never dimmed with opacity: the pair guarantees AA for solid
  white only, and white at 80 % over a ground that just passes composites to about 3:1. The quieter lines are quieter by
  size and weight. A control on the tint inverts the pair — the foreground as the pill, the tint as its words, as
  AltStore's Get is on a tinted row — or is an outline in the foreground; never glass, which sits at 3:1 on a bare tint,
  and never the key colour, which vanishes on a hero that is the key colour.
- Over artwork whose colour nobody can predict — a screenshot, a header image — the words are white on a shade to black,
  and the pill is glass: `text-white`, `to-black/60`, `bg-white/25`. Those are Tailwind's own palette and the one place
  a fixed colour is right, because the ground under them is not ours.

## Typography

One family: the platform UI stack, `system-ui` first, so nothing downloads before text renders. `font-wordmark` is
Chakra Petch, for the STiX source's own lockup and nothing else.

The scale is `apps.apple.com`'s, one scale at every width — the website sets its `h1` at 26px on a phone as on a desktop
— declared as eleven roles in `rem`, and Dynamic Type is honoured by one declaration —
`html { font: -apple-system-body }` on iOS — so every size follows the reader's chosen text size (ADR 0042, spec §20.4).
A component names the role and never a size; the weight stays `font-*`, the App Store's "emphasized" being 700 on a
title and 600 on everything else.

| Role               | Size / line | Where                                                           |
| ------------------ | ----------- | --------------------------------------------------------------- |
| `text-header`      | 34 / 40     | the product hero's name; the feature card's title from `lg`     |
| `text-large-title` | 26 / 32     | every page title, in an 11px band                               |
| `text-title-1`     | 22 / 26     | the ribbon's figures; the hero card's title below `lg`          |
| `text-title-2`     | 17 / 22     | section titles; the hero's subtitle                             |
| `text-title-3`     | 15 / 20     | a row's name; sidebar rows; the hero pill                       |
| `text-headline`    | 13 / 16     | the pill; chips; the chart card's name                          |
| `text-body`        | 13 / 16     | publisher text; the row's line under the name at `text-callout` |
| `text-callout`     | 12 / 15     | a row's subtitle; a card's eyebrow; the footer                  |
| `text-subhead`     | 11 / 14     | the ribbon's labels; the chart card's pill                      |
| `text-footnote`    | 10 / 13     | sidebar group labels; the smallest meta                         |
| `text-caption`     | 10 / 13     | the dots' labels; anything smaller than a footnote              |

Rules that hold:

- Headings carry `text-wrap: balance` and paragraphs `text-wrap: pretty`, from the base layer, so nothing has to say so.
- A number a reader compares — a version, a size, a count, a rank — is `tabular-nums`, so a strip of them does not
  wobble as it scrolls.
- A role is chosen, never a size. `text-lg` on its own tells the next reader nothing; "the section title on desktop"
  tells them where to look it up.
- Publisher copy is clamped with a control to expand, never truncated silently, and carries `lang` when the feed said
  what language it is in.

## Layout

The App Store is three interfaces, not one that shrinks. Below 640 px it is a phone: tinted full-bleed heroes, grouped
rows, a floating tab bar, sheets from the bottom edge. From 640 to 1023 px it is a tablet: the phone's anatomy in a
wider column, with sheets as centred dialogs. From 1024 px it is `apps.apple.com`: a sidebar, small lockups in a grid,
no chrome at the edges. The breakpoints are Tailwind's own — `sm` 640, `lg` 1024, `xl` 1280, `2xl` 1536 — and the lines
are asserted at every width by the end-to-end matrix.

| Measure                | Phone                                              | Tablet                 | Desktop                                           | App Store measured             |
| ---------------------- | -------------------------------------------------- | ---------------------- | ------------------------------------------------- | ------------------------------ |
| Gutter                 | `px-4`                                             | `px-6`                 | `px-10`                                           | 16 / 25 / 40                   |
| Content width          | fluid                                              | fluid                  | `max-w-7xl`                                       | fluid to 1180 at 1440          |
| Sidebar                | —                                                  | —                      | `w-64`, `px-6`, sticky, never collapsible         | 260, 25                        |
| Sidebar row            | —                                                  | —                      | `h-8 rounded-md text-sm`, glyph `size-4.5`        | 207 × 30, radius 6, 15 type    |
| Vertical rhythm        | sections `gap-8`                                   | `gap-8`                | `gap-10`                                          | 32 / 40                        |
| Hero height            | content                                            | `min-h-52`             | `min-h-72`, words centred in the band             | 200 / 286                      |
| Hero icon (app)        | `size-32 rounded-icon`                             | `size-32 rounded-icon` | `size-48 rounded-icon`                            | 128 / 128 / 194                |
| Hero icon (source)     | `size-24 rounded-full`                             | `size-32 rounded-full` | `size-48 rounded-full`                            | AltStore's source icon         |
| Hero padding           | `px-4 pt-14 pb-6`                                  | `p-6`                  | `px-10 py-10`                                     | web 25 / 40                    |
| Row icon               | `size-16 rounded-icon`                             | same                   | same                                              | iOS 64; web 64                 |
| Row ground             | none; an inset hairline under the words            | same                   | none, no line; `gap-4`                            | iOS list row; web lockup       |
| Lockup grid            | one column, `gap-2`                                | `grid-cols-2 gap-x-6`  | `grid-cols-3 gap-x-10 gap-y-6`, `2xl:grid-cols-4` | 353 wide, 40 × 24 gaps         |
| Shelf                  | `shelf-gap-4`, bleeds to the edge                  | `shelf-gap-6`          | `shelf-gap-6`, clipped at the column              | whole cards, never a cut       |
| Lockup columns (shelf) | `shelf-cols-11/10`, three rows                     | `shelf-cols-2`         | `shelf-cols-3`, `2xl:shelf-cols-4`                | the "Top Free" shelf           |
| Feature card           | `shelf-cols-1`, `aspect-3/4`                       | `shelf-cols-2`         | `shelf-cols-3`, `aspect-3/4`, `rounded-2xl`       | 393 × 526, radius 17           |
| Feature card lockup    | icon `size-10`, `text-sm` / `text-xs`              | same                   | same                                              | 40 icon, 15 / 12 type          |
| Hero card (home)       | `shelf-cols-1`, `aspect-3/4`, dots                 | same                   | `aspect-13/6`, `rounded-2xl`, dots, `text-4xl`    | 1054 × 488, radius 17, 34 type |
| Chart card grid        | `grid-cols-2 gap-3`                                | `grid-cols-3 gap-4`    | `grid-cols-4 gap-6`, `xl:grid-cols-5`             | 5 across at 1440               |
| Chart card shelf       | `shelf-cols-11/5`                                  | `shelf-cols-3`         | `shelf-cols-4`, `xl:shelf-cols-5`                 | 5 across at 1440               |
| Category tile          | `grid-cols-2 gap-3`, `aspect-video`                | `grid-cols-3`          | `grid-cols-4 gap-4`, `xl:grid-cols-5`             | the Categories grid            |
| Chart card             | `Card` `p-4 gap-2`, icon `size-14`, rank `text-sm` | same                   | same                                              | 192 square, 57 icon, 24 pad    |
| Screenshot             | `h-78 w-auto rounded-xl`                           | same                   | `h-136 w-auto rounded-2xl`                        | one height, 539 at 1440        |
| Screenshot gap         | `gap-3`                                            | `gap-3`                | `gap-5`                                           | 12 / 20                        |
| Ribbon                 | snap strip, item `min-w-24`                        | snap strip             | spread, `justify-between`                         | scrolls below 1024             |
| Information            | inset list, `bg-card rounded-2xl px-4`             | same                   | `grid-cols-2 gap-x-5 gap-y-6`, `xl:grid-cols-3`   | 1 col / 3 cols at 24 × 20      |
| News card              | `shelf-cols-1`, `aspect-4/5`, art 3:2              | `grid-cols-2`          | `grid-cols-3`                                     | a Today story card             |
| Nav bar                | `h-11`, material once collapsed                    | same                   | —                                                 | 44                             |
| Tab bar                | `h-14`, floating, `inset-x-3 bottom-3`             | same                   | —                                                 | 49 above the home indicator    |

Rules that hold:

- The desktop hero is full-bleed across the content column with its content inset by the gutter, as `apps.apple.com`
  does. On a phone it runs under the transparent nav bar, and the icon, title and Get pill sit in the tinted ground the
  way AltStore's own app header does.
- Safe areas are `env()` values set where they apply — the tab bar's bottom, the hero's top — and never a token: a phone
  with a home indicator needs the bar above it and no other size exists.
- A shelf snaps natively. The scrolling is the browser's, because on iOS the momentum is the affordance; `carousel` and
  `scroll-area` are deliberately not used, and `docs/ui-drift/` says so.
- A grid when the set is large and the items are equal; a shelf when items are browsable at a glance; a river when order
  carries meaning. Composition below says when.

## Elevation & Depth

Elevation is a reason, not a decoration. A surface is raised because it is temporarily above the page — a popover, a
sheet, a dialog — or because it is a card that a reader picks from a set, and never to make a flat thing look nicer.

| Surface                        | Light                                                             | Dark                                        |
| ------------------------------ | ----------------------------------------------------------------- | ------------------------------------------- |
| Chart card, feature card       | `shadow-sm`; `shadow-md` on hover                                 | `shadow-none`; `card` rises on its own      |
| Hero, row, ribbon, information | none                                                              | none                                        |
| Nav bar, tab bar               | `bg-background/80` `backdrop-blur-xl`, `shadow-lg` on the tab bar | the same material                           |
| Sheet, dialog, popover         | Luma's own shadow, on `popover`                                   | the same                                    |
| Feature card's bottom lockup   | `bg-black/15` `backdrop-blur-xl` over the artwork                 | the same, because the artwork is the ground |

Dark mode carries almost no elevation because it does not need it: `card` is a lighter grey than `background`, so a card
already sits above the page, and a shadow on black paints nothing. Under `prefers-reduced-transparency` every material
becomes its opaque token.

## Shapes

Radii are shadcn's, derived from one `--radius` (`0.625rem`) by the Luma preset's own multipliers: `sm` 6, `md` 8, `lg`
10, `xl` 14, `2xl` 18, `3xl` 22, `4xl` 26 px. A pill is `rounded-full`. The one shape token of our own is
`--radius-icon: 22.37%`, the ratio of iOS's icon mask, so `rounded-icon` is the corner of every app icon at every size —
a ratio of the element rather than a length, which is why it has no place on the pixel scale.

| Shape                    | Radius                                                     |
| ------------------------ | ---------------------------------------------------------- |
| App icon, any size       | `rounded-icon`                                             |
| Source icon              | `rounded-full`                                             |
| Hero icon tile           | `rounded-icon` with `ring-2 ring-white/30` and `shadow-lg` |
| Chart card               | `rounded-3xl`, white on `shadow-md` in light               |
| Feature card, story card | `rounded-2xl`                                              |
| Screenshot               | `rounded-xl` on a phone, `rounded-2xl` from `lg`           |
| Inset list, information  | `rounded-2xl`                                              |
| Pill, badge, tab bar     | `rounded-full`                                             |
| Sheet                    | the iOS curve, `rounded-t-4xl`, with the grabber           |

Rules that hold:

- Use a scale level, never an arbitrary radius. `rounded-[17px]` is a token that escaped the system.
- Nested corners are concentric: an inner radius equals the outer radius minus the padding between them, so the curves
  stay parallel.

## Motion

Motion is `transition-[color,background-color,opacity,transform,box-shadow] duration-200 ease-out` on anything that
responds to a pointer, and nothing else moves on its own.

| Interaction               | What happens                                                                    |
| ------------------------- | ------------------------------------------------------------------------------- |
| Press a row or a card     | `active:opacity-70`                                                             |
| Press a button            | Luma's `active:translate-y-px`                                                  |
| Hover a feature card      | the artwork darkens by `brightness-95`, the card lifts to `shadow-md`           |
| Hover a section title     | the chevron moves `translate-x-px`                                              |
| Page a shelf              | `scroll-smooth`, one viewport per press of the arrow                            |
| Open a sheet              | 400 ms on the iOS curve, from the bottom edge, with the scrim fading in         |
| Scroll a large title away | the nav bar's material and title fade in over 200 ms                            |
| Scroll down past the fold | the tab bar slides away; it returns the moment the reader turns round           |
| Open an app from a row    | the icon morphs into the hero's icon through a view transition, where supported |

Under `prefers-reduced-motion` every transition is `motion-reduce:transition-none`, the tab bar never hides, the shelf
pages without smoothing and the view transition is off. A transition that carries meaning has a non-animated equivalent,
not just a shorter duration.

## Components

Two layers, and the boundary between them is the framework. `packages/ui/src/components` is the shadcn Luma set —
thirty-five primitives on UI SDK, vendored unmodified except where `docs/ui-drift/` records a deliberate divergence,
with the reason and the condition for reverting it. They are shadcn's, documented by shadcn, and are not restated here.

`apps/web/components/storefront` is ours: the App Store's anatomy, composed from those primitives. They live in the
application rather than in the package because they use the framework — `next/image` owns lazy loading, the `sizes` hint
and the blur placeholder, and `next/link` owns prefetching — and a package that must not depend on Next cannot have
either.

Three rules run through all of them. **Strings arrive as props**, including the accessible name of a component's own
close button, so that nothing has to be reopened to be translated. **Every part carries `data-slot`**, so a caller can
reach a part without knowing the class. **A value comes from a shadcn scale before it is invented**; the exception is
colour, because the brand is the one thing a framework default cannot supply.

Every component below has a story with data from the shared fixture corpus, reviewed in both schemes at phone, tablet
and desktop. The story is `Storefront/<name>`.

| Component            | Anatomy                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `action-sheet`       | `ResponsiveDialog` over a list of deep links, each carrying the clients it is for, plus a copy action and an aside the page fills with a QR tile from 640px                                                                                                                                                                                                                                                                                |
| `ambient-background` | `apps.apple.com`'s wash behind the top of its Apps and grouping pages: one layer per hero card in a box the column's width and the page's height — the artwork under the veil and the page ground, blurred and scaled, with the desaturated overlay blended at .3 — the current card's showing, crossfading as the strip pages                                                                                                             |
| `app-icon`           | `AspectRatio` squircle over `next/image` at the App Store's 23 % mask with its 0.5px inset stroke, a stored blur placeholder, a tinted initial tile behind it, and a view-transition name when the row is the one that morphs                                                                                                                                                                                                              |
| `app-row`            | `apps.apple.com`'s small lockup, and itself the link: a 64px icon, 16px to the words, the name at title-3 semibold on two lines, the subtitle at callout, a rank at title-1 when the shelf is ranked, and the View pill as the link's own words; the iOS list row with an inset hairline below `sm`                                                                                                                                        |
| `available-from`     | The carriers of one app as rows, the canonical one marked, each with its round mark, its version and its health, the name linking to that carrier's page and Get opening that carrier's own install sheet through `installFor`                                                                                                                                                                                                             |
| `category-chip`      | `apps.apple.com`'s chip: 29px, rounded at 9, white on the small shadow, a 16px glyph in the key colour before the word at headline semibold; a link on the home, a pressed-state button on browse                                                                                                                                                                                                                                          |
| `category-tile`      | `apps.apple.com`'s category tile: sixteen by nine, rounded at 12, the category's colour through the tint pair lightened towards the top, the glyph at the corner, the name at title-2 bold at the foot, the soft-light scrim under the pointer                                                                                                                                                                                             |
| `chart-card`         | `apps.apple.com`'s Top Charts card, and itself the link: rounded at 24 on the small shadow, 24px of padding, the rank at title-1 in the corner, a centred 64px icon, the name at headline semibold on two lines, the line at callout, the small pill at the foot                                                                                                                                                                           |
| `deferred-image`     | An image from a host the optimiser cannot reach, rendered without a source until its tile is near the viewport, with a `noscript` fallback; a server component, so a page of them costs nothing to hydrate                                                                                                                                                                                                                                 |
| `deferred-images`    | The one observer for the page that gives every deferred image its source as it comes near the viewport, and watches for the ones a later page adds; mounted once in the layout                                                                                                                                                                                                                                                             |
| `empty-state`        | shadcn `Empty` with a title, a sentence and an optional way out — never a bare "nothing here"                                                                                                                                                                                                                                                                                                                                              |
| `feature-card`       | `apps.apple.com`'s Today card, layer for layer: the artwork on the tint at three by four, the protection layer on the card material, the eyebrow at callout semibold over the title at the header role, the 80px chin on a fifth of black with the 48px lockup and a glass pill, the soft-light scrim under the pointer                                                                                                                    |
| `footer`             | `apps.apple.com`'s footer from `sm`: the locale row with a hairline between entries, the line of small print, the links row, at callout size on the footer ground; a phone has the settings sheet instead                                                                                                                                                                                                                                  |
| `health-dot`         | A coloured dot with a text label beside it, never colour alone                                                                                                                                                                                                                                                                                                                                                                             |
| `hero`               | `apps.apple.com`'s product header: the publisher's colour as the ground through the tint pair, the artwork washed on the hero material and shaded to the foot, the 194px icon, the name as the page `h1` at the header role, the subtitle at title-2 bold, a meta line, the actions and, on a source, the ribbon; 286px from `lg` with the lockup centred                                                                                  |
| `hero-card`          | `apps.apple.com`'s expanded-media card: the publisher's colour as the ground on a hairline border, the screenshot standing at the card's height at its own ratio — pinned to the end from `lg`, centred below — under a 40px backdrop blur masked to the words' corner, the eyebrow at the tall callout over the title at the header, the subtitle, a hairline and the 64px lockup with the transparent pill; one link over the whole card |
| `hero-carousel`      | `apps.apple.com`'s lead on its Apps and category pages: the expanded-media cards as a one-column shelf paged by its dots, under the ambient glow — the first card's artwork blurred at 1.5 scale behind the page's top, clipped to the column                                                                                                                                                                                              |
| `hero-strip`         | The hero carousel's island: the one-column strip and the ambient background, joined by which card the strip is on; the cards arrive rendered on the server                                                                                                                                                                                                                                                                                 |
| `info-grid`          | The Information section: a `dl` that is iOS's flat list with hairlines on a phone and `apps.apple.com`'s two- and three-column grid at 24 × 20 from `lg`, the term at body in the secondary label 4px over the value at body                                                                                                                                                                                                               |
| `intent-link`        | A link that has no look of its own and prefetches when a pointer, the focus or a finger reaches it, rather than on sight; every card, row and inline link is one, and the bars' own destinations are not                                                                                                                                                                                                                                   |
| `lightbox`           | `ResponsiveDialog` holding one screenshot at full size, named by what it shows                                                                                                                                                                                                                                                                                                                                                             |
| `lockup-columns`     | The App Store's Top Free shelf: a `shelf` whose children are columns of three `app-row`s, snapping per column, numbered across the columns when ranked                                                                                                                                                                                                                                                                                     |
| `news-card`          | `apps.apple.com`'s event card: the date above the card in the key colour, the card white and rounded at 17 on the small shadow, its media sixteen by nine on the item's colour through the tint pair with the artwork covering it and the title at title-3 over the shaded foot, and the app the item names in the chin as an `app-row` outside the link                                                                                   |
| `notice-gate`        | A dismissible notice for one label class, with a glyph, under the hero and inside the page as the App Store's own; remembered in localStorage, and it fails towards showing again rather than towards silence                                                                                                                                                                                                                              |
| `menu-bar`           | Phone only, below `sm`: `apps.apple.com`'s 44px bar on the card ground under the 1px shadow — the hamburger, a 44 × 44 button with two 20 × 2 bars in the key colour, 12px in; the wordmark centred as the way home; the sidebar opening as a drawer from the inline start, a dialog that closes on Escape, the scrim and any navigation. No tab bar and no nav bar, as the website has none.                                              |
| `page-title`         | Every hub page's large title at the large-title role — `apps.apple.com`'s 26px with 11px above and below, at every width — the `h1`, an optional lede at body and an optional trailing control beside it from `sm`; the chrome's nav bar takes it over on a phone                                                                                                                                                                          |
| `pagination`         | Previous, next and the count for the directory, as links so a crawler follows them; the end that has nowhere to go is a disabled `span`; one page renders none                                                                                                                                                                                                                                                                             |
| `permissions`        | `Card` per group, each row a name and a sentence — never an entitlement key, which `@altshelf/core/permissions` translates first                                                                                                                                                                                                                                                                                                           |
| `report-link`        | A quiet link to the issue form, with the source prefilled                                                                                                                                                                                                                                                                                                                                                                                  |
| `ribbon`             | `apps.apple.com`'s information ribbon: a `dl` of subhead semibold labels in capitals over title-1 bold tabular values with a subhead line under each, 4px apart, a snap strip on a phone and spread from `lg`, each item optionally scoped to the stores it is true for                                                                                                                                                                    |
| `screenshots`        | Tabs per device over a shelf of `next/image` at one height — 312px on a phone, 563 from `lg`, rounded at 17 with the inset stroke — each opening the lightbox, with the devices named at body over a hairline under the strip as the App Store does                                                                                                                                                                                        |
| `search-field`       | `InputGroup` with a debounce, reporting the query once the typing settles                                                                                                                                                                                                                                                                                                                                                                  |
| `section-header`     | `apps.apple.com`'s title-action-wrapper: the title at title-2 bold and the one link that opens the whole list — iOS's See all at the right on a phone, the title as the link with a 12px chevron that moves a pixel under the pointer from `sm` — a lede at body 3px beneath, 13px to the shelf                                                                                                                                            |
| `search-card`        | `apps.apple.com`'s search result, and itself the link: the card colour rounded at 28 on the medium shadow with 16 inside, the 48px icon beside the name at headline bold over the line under it, the View pill at the end, and under the row three of the phone's screenshots in thirds at 8 apart — the tablet's in halves when those are all there are, none for a sensitive app                                                         |
| `segmented`          | `ToggleGroup` that cannot empty itself: `apps.apple.com`'s segmented control — a 30px pill on the secondary fill, the chosen segment white on the small shadow, the words at body semibold — that scrolls on a phone, or the sidebar's rows with a glyph each                                                                                                                                                                              |
| `sensitive`          | The blur over flagged artwork, lifted per element and per page by a glyph control whose words are read out, and shown where a hero or a card has room; the blur comes from `html[data-nsfw]` in CSS, so it is never briefly absent                                                                                                                                                                                                         |
| `share-button`       | The platform's share sheet where there is one, the clipboard where there is not, with a word in a live region; `glass` over a hero, `outline` on the page; the word hidden below `lg`                                                                                                                                                                                                                                                      |
| `shelf`              | `apps.apple.com`'s shelf-grid: a focusable column-flow grid on `shelf-cols-*`, `shelf-gap-*` and `shelf-rows-*`, bleeding 15px for shadows and masked over that bleed from `lg`, with 28 × 64 paddles on the thick material that fade out at either end, the dots pill at the foot from `xl`, and the strip running under the gutter to the screen edge below `lg`                                                                         |
| `sidebar`            | `apps.apple.com`'s navigation from `sm`, never collapsible: the lockup with the store menu, the bordered search field as a plain GET, the sections, a source's own sections as a group named for it, the Categories, and the appearance control at the foot                                                                                                                                                                                |
| `source-card`        | A `chart-card` for a publisher: the round mark, the name, how many apps it carries, the trust badge, the health dot and the flags; its link carries `data-trust` and `data-health`                                                                                                                                                                                                                                                         |
| `source-icon`        | The round mark a source gets, where an app gets a squircle                                                                                                                                                                                                                                                                                                                                                                                 |
| `source-url-chip`    | The feed address with a copy control that says so afterwards                                                                                                                                                                                                                                                                                                                                                                               |
| `store-menu`         | The sidebar lockup's menu: `apps.apple.com`'s platform switcher with the store filter behind it — "AltShelf for AltStore PAL ⌄" — a UI SDK menu of the four stores with the current one checked; it writes `html[data-store]` as `store-switch` does                                                                                                                                                                                       |
| `store-switch`       | `segmented` bound to the store preference; it writes `html[data-store]` so rows hide in CSS rather than by re-rendering                                                                                                                                                                                                                                                                                                                    |
| `text`               | Publisher copy at body on 18px leading: clamped with a control to expand, linkified conservatively, carrying `lang` when the feed said what language it is                                                                                                                                                                                                                                                                                 |
| `theme-toggle`       | `segmented` bound to next-themes, which owns the class and the stored value                                                                                                                                                                                                                                                                                                                                                                |
| `trust-badge`        | `Badge` naming what a reviewer decided, worded as information rather than as a verdict                                                                                                                                                                                                                                                                                                                                                     |
| `whats-new`          | The latest version's notes through `text` at three lines, the version and its date at body in the secondary label in a column at the end from `lg`, and the Version history link as the section's own link; a version with no notes says so                                                                                                                                                                                                |
| `wordmark`           | The source's name as a lockup, splitting across two elements, named explicitly because an accessible-name computation would join them without the space                                                                                                                                                                                                                                                                                    |

**Deliberate non-uses**, each recorded in `docs/ui-drift/`: `carousel` and `scroll-area` for the shelf, because embla
replaces native scrolling with transforms and the reference contains no scroll-snap at all; `avatar` for the app icon,
because it mounts no `img` until the artwork has loaded and preloads eagerly, so `loading="lazy"` never applies; and
every third-party registry beyond one item, because each brings its own `button` and `utils` beside Luma.

## Copy and voice

Sentence case everywhere — headings, buttons, labels, and the first word of a sheet title. Not Title Case.

Use the App Store's vocabulary, because it is the vocabulary the audience already has: **Get**, **Add**, **Share**,
**What's New**, **Information**. Not "Download", not "Install", not "Changelog", not "Metadata".

**Nothing technical appears on screen.** No bundle identifiers, file names, JSON, hashes, build numbers, HTTP status
codes or stack traces. If a person cannot act on it, it does not belong in the interface — it belongs in a log.

Notices, trust levels and flags are worded as information, not as accusation or endorsement. "Unverified source" says
what AltShelf knows; "Untrusted source" says what AltShelf thinks, and AltShelf does not think. Two sentences: what the
label means, and that AltShelf does not host the files.

## Composition

One job per screen. A page answers one question, and everything on it either answers that question or gets out of the
way.

Hero, then evidence, then action. The hero says what this is; the evidence — screenshots, version history, the source's
other apps — supports it; the action is the single thing you came to press, and it stays reachable while you read.

A shelf when items are browsable and comparable at a glance. A river when order carries meaning, as with news and
version history. A grid when the set is large and the items are equal.

Every list needs three states beyond its happy path, all three designed rather than defaulted: empty (say what would be
here and how to make it so), loading (hold the layout — never let content jump), and error (say what failed and what the
reader can do, which is often "nothing, we are retrying").

## Anti-patterns

Check yourself against this list before opening a pull request.

1. **Cards inside cards.** One level of surface. If content inside a card needs separating, use space or a hairline.
2. **A second accent colour.** There is one. A second one means neither is the thing to press.
3. **Arbitrary Tailwind values.** `p-[25px]` is a token that escaped the system. Add it to `globals.css` or use the
   scale.
4. **Lucide, Radix or Base UI.** Icons are Hugeicons, primitives are UI SDK. The bans are enforced by the house lint
   plugin.
5. **Gradients or glass on every surface.** They are accents. Applied everywhere they stop meaning anything and cost
   paint time on a phone.
6. **A centred dialog on a phone.** Phones get sheets from the bottom edge. Centred dialogs are a desktop shape.
7. **A sheet without the iOS curve.** The corner radius and the grabber are what make it read as a sheet rather than a
   panel that slid up.
8. **A token this repository invented.** The vocabulary is shadcn's. If a value needs a name the framework does not
   have, that is a decision — make it in `stylesheet.test.ts`, not in a component.
9. **An image without `sizes`.** A responsive image without `sizes` downloads the largest variant to every phone.
   Enforced by the `next-image-sizes` rule.
10. **An identifier on screen.** See Copy and voice. If it looks like a machine wrote it, it does not go in front of a
    person.

## Do's and Don'ts

| Do                                                        | Don't                                       |
| --------------------------------------------------------- | ------------------------------------------- |
| Define a colour, radius or spacing value in `globals.css` | Write a literal into a component            |
| Run `pnpm design:sync` after a token change               | Edit this file's frontmatter by hand        |
| Use a scale level for radius and spacing                  | Use an arbitrary value in brackets          |
| Import a primitive from UI SDK, in `packages/ui`          | Reach for Radix, Base UI, or `vaul`         |
| Use a Hugeicon through the icon wrapper                   | Import from `lucide-react`                  |
| Write sentence case                                       | Write Title Case                            |
| Say "Get" and "What's New"                                | Say "Download" and "Changelog"              |
| Design the empty, loading and error states                | Ship the happy path and default the rest    |
| Give a raised surface a reason to be raised               | Add a shadow because the card looked flat   |
| Record deliberate shadcn divergence in `docs/ui-drift/`   | Change a vendored component and say nothing |
