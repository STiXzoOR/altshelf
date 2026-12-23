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
  popover: oklch(0.985 0.002 286)
  popover-foreground: oklch(0 0 0 / 0.88)
  primary: oklch(0.48 0.0855 198.88)
  primary-foreground: oklch(1 0 0)
  secondary: oklch(0 0 0 / 0.1)
  secondary-foreground: oklch(0 0 0 / 0.88)
  muted: oklch(0 0 0 / 0.06)
  muted-foreground: oklch(0 0 0 / 0.6)
  accent: oklch(0 0 0 / 0.09)
  accent-foreground: oklch(0 0 0 / 0.88)
  destructive: oklch(0.6542 0.2321 28.66)
  border: oklch(0 0 0 / 0.12)
  input: oklch(0 0 0 / 0.15)
  ring: oklch(0.48 0.0855 198.88)
  tint: oklch(0.48 0.0855 198.88)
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

AltShelf is the App Store on every screen: `apps.apple.com` on a desktop, and the App Store app on an iPhone and an
iPad. There are three chromes, one for each class of device, and CSS alone chooses between them.

- **iPhone.** A floating glass tab bar at the bottom — Today, Apps, Games, Sources — with Search as a round glass button
  beside it. Each tab opens on a large title, and a pushed page has a floating glass back button.
- **iPad, and a narrow desktop window.** The same tabs in a floating glass bar at the top centre, a button for the
  sidebar at the start and Search at the end.
- **Desktop.** A floating glass sidebar, with the page's own colour running underneath it.

The same components are inside all three. The chrome changes; the content does not.

The surface language is Luma's, with glass where iOS and macOS put it. Corners are generous, borders are hairlines, and
content is solid and rests on one flat ground. **Glass is the floating control layer and nothing else.** There is
exactly one accent colour in the interface, and it is used for the thing you are meant to press.

A source may carry its own brand — STiX Apps has its own icon and wordmark, and its storefront shows them — but a source
brand decorates a shelf inside AltShelf; it never replaces the shelf. The chrome stays AltShelf's so that moving between
sources feels like moving between rooms in one building. A publisher's colour is painted in exactly one kind of place:
the hero that is about that publisher, or that publisher's app, and the cards that carry their artwork.

## Colors

Tokens are declared as `:root` and `.dark` pairs in `packages/ui/src/styles/globals.css` and nowhere else. The
frontmatter carries the light scheme, because the format has no theme modes; the dark values live in the table below and
in `brand.css`. Every value is a measurement of iOS or of AltStore, or one the redesign settled, stored in `oklch()`
(ADR 0033) with its sRGB value in the stylesheet's comment; the key colour is AltStore's teal (ADR 0031).

| Token                        | Light                                 | Dark                                 | Means                                               |
| ---------------------------- | ------------------------------------- | ------------------------------------ | --------------------------------------------------- |
| `background`                 | `oklch(0.9707 0.0027 286.35)`         | `oklch(0.1957 0 0)`                  | the page                                            |
| `foreground`                 | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | primary text                                        |
| `card`                       | `oklch(1 0 0)`                        | `oklch(0.255 0 0)`                   | the grouped surface: rows on a phone, chart cards   |
| `card-foreground`            | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | text on a card                                      |
| `popover`                    | `oklch(0.985 0.002 286)`              | `oklch(0.235 0 0)`                   | a sheet, a dialog, a popover                        |
| `popover-foreground`         | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | text on one                                         |
| `primary`                    | `oklch(0.48 0.0855 198.88)`           | `oklch(0.7579 0.082 172.68)`         | the key colour: the Get pill, links, the focus ring |
| `primary-foreground`         | `oklch(1 0 0)`                        | `oklch(0.16 0.02 180)`               | text on the key colour; it inverts in dark          |
| `secondary`                  | `oklch(0 0 0 / 0.1)`                  | `oklch(1 0 0 / 0.1)`                 | the segmented control's track, the search field     |
| `secondary-foreground`       | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | text on it                                          |
| `muted`                      | `oklch(0 0 0 / 0.06)`                 | `oklch(1 0 0 / 0.1)`                 | the second surface: the footer, a hover ground      |
| `muted-foreground`           | `oklch(0 0 0 / 0.6)`                  | `oklch(1 0 0 / 0.64)`                | secondary text                                      |
| `accent`                     | `oklch(0 0 0 / 0.09)`                 | `oklch(1 0 0 / 0.16)`                | a selected row, a pressed chip                      |
| `accent-foreground`          | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | text on it                                          |
| `destructive`                | `oklch(0.6542 0.2321 28.66)`          | `oklch(0.6633 0.2236 28.29)`         | iOS red, never the only signal                      |
| `border`                     | `oklch(0 0 0 / 0.12)`                 | `oklch(1 0 0 / 0.13)`                | the hairline separator                              |
| `input`                      | `oklch(0 0 0 / 0.15)`                 | `oklch(1 0 0 / 0.15)`                | the search field's border                           |
| `ring`                       | `oklch(0.48 0.0855 198.88)`           | `oklch(0.7579 0.082 172.68)`         | the focus outline, which is the key colour          |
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
  no shadow in dark mode.
- The dark page follows the chrome. It is black under the iPhone's and the iPad's, as in the iOS App Store, and
  `oklch(0.1957 0 0)` under the desktop's, as on `apps.apple.com`. The card goes with it: `oklch(0.2393 0 0)` on black,
  and the table's value on the desktop. The light page is one ground everywhere.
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
  and the pill is clear glass: `text-white`, `to-black/60`, `material-clear`. That is the one place a fixed colour is
  right, because the ground under it is not ours. Clear glass carries 35 % of black inside its own shape, so white words
  on it reach AA over white art under the shade a card or a header lays there, 62 % and 72 % of black.

## Typography

One family: the platform UI stack, `system-ui` first, so nothing downloads before text renders. `font-wordmark` is
Chakra Petch, for the STiX source's own lockup and nothing else.

The scale is eleven roles, and each has two sizes: iOS's under the iPhone and iPad chromes, and the desktop's own under
the desktop's. A component names the role and never a size, so it says nothing about the device. All are in `rem`, and
Dynamic Type is honoured by one declaration — `:root { font: -apple-system-body }` on iOS — so every size follows the
reader's chosen text size. That root is 17 px at iOS's default setting, so every rem in `globals.css` is times
`--rem-scale`, 16/17 there and 1 elsewhere, and an iPhone paints the sizes below. The weight stays `font-*`: 700 on a
title and 600 on everything else that is emphasised.

Three roles are set a little tighter, at both sizes: `text-header` and `text-large-title` at `-0.014em`, and
`text-title-2` at `-0.008em`. The role carries it, so a component adds no `tracking-*` of its own; the product's name in
its header is the exception, at `-0.02em`.

| Role               | iPhone and iPad | Desktop | Where                                              |
| ------------------ | --------------- | ------- | -------------------------------------------------- |
| `text-header`      | 28 / 32         | 34 / 40 | a product's name; a hero card's title              |
| `text-large-title` | 34 / 41         | 28 / 34 | the page title                                     |
| `text-title-1`     | 20 / 25         | 22 / 26 | the ribbon's figures; a rank                       |
| `text-title-2`     | 22 / 28         | 20 / 26 | a section's title; a tile's and a news card's      |
| `text-title-3`     | 16 / 21         | 15 / 20 | a row's name; the sidebar's rows                   |
| `text-headline`    | 15 / 20         | 13 / 16 | the pill; chips; a search card's name              |
| `text-body`        | 15 / 20         | 15 / 22 | publisher text and everything read as a paragraph  |
| `text-callout`     | 13 / 17         | 13 / 17 | a row's subtitle; an eyebrow; the footer           |
| `text-subhead`     | 11 / 13         | 11 / 14 | the ribbon's labels; the chart card's pill         |
| `text-footnote`    | 10 / 12         | 10 / 13 | a tab's label; the sidebar's group labels          |
| `text-caption`     | 10 / 12         | 10 / 13 | the dots' labels; anything smaller than a footnote |

Rules that hold:

- Headings carry `text-wrap: balance` and paragraphs `text-wrap: pretty`, from the base layer, so nothing has to say so.
- A number a reader compares — a version, a size, a count, a rank — is `tabular-nums`, so a strip of them does not
  wobble as it scrolls.
- A role is chosen, never a size. `text-lg` on its own tells the next reader nothing; "the section title" tells them
  where to look it up.
- Publisher copy is clamped with a control to expand, never truncated silently, and carries `lang` when the feed said
  what language it is in.

## Layout

The App Store is three interfaces, not one that shrinks. Which one a reader gets is decided by the size of the screen
and by the pointer, never by the user agent, and exactly one of these three variants matches on any screen:

| Variant    | Matches                                                             | Which is                                  |
| ---------- | ------------------------------------------------------------------- | ----------------------------------------- |
| `phone:`   | `(width < 740px) or (height < 600px)`, unless `desktop:` matches    | an iPhone, in portrait and in landscape   |
| `tablet:`  | `(width >= 740px) and (height >= 600px)`, unless `desktop:` matches | an iPad, and a narrow window on a desktop |
| `desktop:` | `(width >= 1000px) and (hover: hover) and (pointer: fine)`          | a wide window with a mouse or a trackpad  |

The class decides the chrome, the dark page's ground, the type and how an overlay presents: a sheet on an iPhone, a
popover or a pushed page on an iPad, a popover or a dialog on a desktop. The width alone still decides what is inside a
page, on `apps.apple.com`'s breakpoints under Tailwind's names: `sm` 484, `md` 740, `lg` 1000, `xl` 1260, `2xl` 1580 and
`3xl` 1940.

**Edge to edge.** A page's or a header's colour reaches both edges of the screen, under the sidebar too. A shelf scrolls
to the screen's edge. What is read keeps to a measure. Four lengths in `globals.css` are the room a page has:
`--gutter`, `--dock` for the sidebar, `--measure` for the content, and `--spare`, what a wider screen leaves on each
side of it. `bleed` is for a shelf inside the gutter: it reaches the edge and rests in line with the content. `flood` is
for colour outside it: the ground reaches both edges and what is on it keeps to the measure. On a phone held sideways
the gutter is the camera's inset when that is the wider.

| Measure                | iPhone                                          | iPad                   | Desktop                                           | App Store measured             |
| ---------------------- | ----------------------------------------------- | ---------------------- | ------------------------------------------------- | ------------------------------ |
| `--gutter`             | 20 px                                           | 28 px, 40 from 900     | 40 px                                             | 16 / 25 / 40                   |
| `--measure`            | fluid                                           | 1260 px                | 1340 px                                           | fluid to 1180 at 1440          |
| `--dock`               | —                                               | —                      | 260 px, the glass inset 12 px inside it           | 260, 25                        |
| Navigation             | a tab bar at the bottom, Search beside it       | a tab bar at the top   | the sidebar                                       | 49 above the home indicator    |
| Sidebar row            | —                                               | —                      | `h-8 rounded-md`, glyph `size-4.5`                | 207 × 30, radius 6, 15 type    |
| Vertical rhythm        | sections `gap-8`                                | `gap-8`                | `gap-10`                                          | 32 / 40                        |
| Hero height            | content                                         | `min-h-52`             | `min-h-72`, words centred in the band             | 200 / 286                      |
| Hero icon (app)        | `size-32 rounded-icon`                          | `size-32 rounded-icon` | `size-48 rounded-icon`                            | 128 / 128 / 194                |
| Hero icon (source)     | as an app's                                     | as an app's            | as an app's                                       | —                              |
| Row icon               | `size-16 rounded-icon`                          | same                   | same                                              | iOS 64; web 64                 |
| Row ground             | none; an inset hairline under the words         | same                   | none, no line; `gap-4`                            | iOS list row; web lockup       |
| Lockup grid            | one column, `gap-2`                             | `grid-cols-2 gap-x-6`  | `grid-cols-3 gap-x-10 gap-y-6`, `2xl:grid-cols-4` | 353 wide, 40 × 24 gaps         |
| Shelf                  | `shelf-gap-4`, `bleed`                          | `shelf-gap-6`, `bleed` | `shelf-gap-6`, `bleed`                            | whole cards, never a cut       |
| Lockup columns (shelf) | `shelf-cols-11/10`, three rows                  | `shelf-cols-2`         | `shelf-cols-3`, `2xl:shelf-cols-4`                | the "Top Free" shelf           |
| Feature card           | `shelf-cols-1`, `aspect-3/4`                    | `shelf-cols-2`         | `shelf-cols-3`, `aspect-3/4`                      | 393 × 526, radius 17           |
| Feature card lockup    | icon `size-10`, `text-title-3` / `text-callout` | same                   | same                                              | 40 icon, 15 / 12 type          |
| Hero card (home)       | `shelf-cols-1`, `aspect-3/4`, dots              | same                   | `aspect-13/6`, dots, `text-header`                | 1054 × 488, radius 17, 34 type |
| Chart card grid        | `grid-cols-2 gap-3`                             | `grid-cols-3 gap-4`    | `grid-cols-4 gap-6`, `xl:grid-cols-5`             | 5 across at 1440               |
| Chart card shelf       | `shelf-cols-11/5`                               | `shelf-cols-3`         | `shelf-cols-4`, `xl:shelf-cols-5`                 | 5 across at 1440               |
| Category tile          | `grid-cols-2 gap-3`, `aspect-video`             | `grid-cols-3`          | `grid-cols-4 gap-4`, `xl:grid-cols-5`             | the Categories grid            |
| Chart card             | `Card` `p-4 gap-2`, icon `size-14`              | same                   | same                                              | 192 square, 57 icon, 24 pad    |
| Screenshot             | `h-78 w-auto rounded-xl`                        | same                   | `h-136 w-auto rounded-2xl`                        | one height, 539 at 1440        |
| Screenshot gap         | `gap-3`                                         | `gap-3`                | `gap-5`                                           | 12 / 20                        |
| Ribbon                 | snap strip, item `min-w-24`                     | snap strip             | spread, `justify-between`                         | scrolls below 1024             |
| Information            | inset list, `bg-card rounded-2xl px-4`          | same                   | `grid-cols-2 gap-x-5 gap-y-6`, `xl:grid-cols-3`   | 1 col / 3 cols at 24 × 20      |
| News card              | `shelf-cols-1`, `aspect-4/5`, art 3:2           | `grid-cols-2`          | `grid-cols-3`                                     | a Today story card             |

Rules that hold:

- Chrome is chosen by a device class and never by a width. A component that needs to know which device it is on says
  `phone:`, `tablet:` or `desktop:`; one that needs to know how much room it has says `sm:` to `3xl:`.
- An affordance for a mouse, such as a shelf's paddles, also asks for `(hover: hover)`, so an iPad never shows one.
- Safe areas are `env()` values set where they apply — the tab bar's bottom, the header's top — and never a token: a
  phone with a home indicator needs the bar above it and no other size exists.
- A shelf snaps natively. The scrolling is the browser's, because on iOS the momentum is the affordance; `carousel` and
  `scroll-area` are deliberately not used, and `docs/ui-drift/` says so.
- A grid when the set is large and the items are equal; a shelf when items are browsable at a glance; a river when order
  carries meaning. Composition below says when.

## Elevation & Depth

Elevation is a reason, not a decoration. A surface is raised because it is temporarily above the page — a popover, a
sheet, a dialog — or because it is a card that a reader picks from a set, and never to make a flat thing look nicer.

Content is solid. A card is `card` on a hairline ring and a soft shadow, and in dark it is a lighter grey than the page,
so it already sits above it.

**Glass is the floating control layer**, in six materials. Each is one utility in `globals.css` with its light and dark
values inside it, and none is ever written by hand in a component.

| Material               | What it is                                                                              | Where                                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `material-glass`       | a translucent fill over a 22 px blur, a hairline edge, a light rim                      | round buttons on the page, chips, search fields, segmented tracks                          |
| `material-glass-thick` | the same, thick enough that what is behind it is a tint and not a shape                 | a surface with words to read: sheets, dialogs, popovers, menus, toasts and the product bar |
| `material-bar`         | the same, with the thinnest fill its words and glyphs read on over black and over white | the tab bar, its Search and the sidebar, which every page scrolls behind                   |
| `material-clear`       | a thin white fill on 35 % black, over a 14 px blur, under white words                   | a control on artwork: Get, Add and the round buttons on a header or a card                 |
| `material-tinted`      | the key colour as a gradient, with a rim and a glow, and no blur                        | the primary action, and nothing beside it                                                  |
| `material-thumb`       | a solid fill a step above the track                                                     | the chosen segment                                                                         |

Glass frosts only what is painted inside its backdrop root: the nearest ancestor with an opacity, a filter, a mask, a
clip, a blend or a backdrop filter of its own. Past that ancestor it shows the page sharp, through its tint. Four rules
keep the root the page:

1. An overlay renders in the browser's top layer, never inside the header, the card or the bar that opened it.
2. No glass inside glass. A control inside a glass panel is a plain fill.
3. No `z-index` wrapper around a header's content. The wash comes first in the document instead, so the glass on the
   header frosts it.
4. Never animate `opacity` on a glass element or on anything around one. The frost goes out while it fades, so move it,
   scale it, or fade a layer inside it.

Under `prefers-reduced-transparency`, and in a browser with no backdrop filter, every material that blurs is a solid
ground with the same edge and shadow. A focus ring paints beside a material's own depth, so a glass control needs
nothing extra for it, and takes no `shadow-*` or resting `ring-*`. Under `prefers-contrast: more` it is solid with a 1
px line in the words' own colour. The primary and the secondary label reach AA on each of those grounds, and white words
reach it on clear glass's.

## Shapes

The radii are literals in `@theme`. Up to `2xl` they are the six corners `apps.apple.com` draws: `xs` 4, `sm` 6, `md` 9,
`lg` 12, `xl` 17 and `2xl` 24 px. Above it are Luma's three, each named for what it shapes: `3xl` 28 for a menu, `4xl`
32 for a card and `5xl` 38 for the iPhone's sheet. A pill is `rounded-full` and not a step. The one shape token of our
own is `--radius-icon: 23%`, the ratio of the App Store's icon mask, so `rounded-icon` is the corner of every icon at
every size, an app's and a source's alike.

| Shape                                                         | Radius                                                           |
| ------------------------------------------------------------- | ---------------------------------------------------------------- |
| App icon and source icon, any size                            | `rounded-icon`; a source icon is never a circle                  |
| Hero icon tile                                                | `rounded-icon` with `ring-2 ring-white/30` and `shadow-lg`       |
| Content card                                                  | `rounded-3xl` on a phone, `rounded-4xl` on an iPad and a desktop |
| Menu, popover, autocomplete panel, the sidebar                | `rounded-3xl`                                                    |
| Dialog                                                        | `rounded-4xl`                                                    |
| The iPhone's sheet                                            | `rounded-5xl`, floating 8 px inside the screen, with the grabber |
| Screenshot                                                    | `rounded-xl` on a phone, `rounded-2xl` from `lg`                 |
| Inset list, information                                       | `rounded-2xl`                                                    |
| Button, chip, segmented control, search field, tab bar, badge | `rounded-full`                                                   |

Rules that hold:

- Use a scale level, never an arbitrary radius. `rounded-[17px]` is a token that escaped the system.
- Nested corners are concentric: an inner radius equals the outer radius minus the padding between them, so the curves
  stay parallel.

## Motion

Motion is `transition-[color,background-color,opacity,transform,box-shadow] duration-200 ease-out` on anything that
responds to a pointer, and nothing else moves on its own.

| Interaction            | What happens                                                                    |
| ---------------------- | ------------------------------------------------------------------------------- |
| Press a row or a card  | `active:opacity-70`                                                             |
| Press a button         | Luma's `active:translate-y-px`                                                  |
| Hover a feature card   | the artwork darkens by `brightness-95`, the card lifts to `shadow-md`           |
| Hover a section title  | the chevron moves `translate-x-px`                                              |
| Page a shelf           | `scroll-smooth`, one viewport per press of the arrow                            |
| Open a sheet           | 400 ms on the iOS curve, from the bottom edge, with the scrim fading in         |
| Open an app from a row | the icon morphs into the hero's icon through a view transition, where supported |

Under `prefers-reduced-motion` every transition is `motion-reduce:transition-none`, the shelf pages without smoothing
and the view transition is off. A transition that carries meaning has a non-animated equivalent, not just a shorter
duration.

## Components

Two layers, and the boundary between them is the framework. `packages/ui/src/components` is the shadcn Luma set —
thirty-six primitives on UI SDK, vendored unmodified except where `docs/ui-drift/` records a deliberate divergence, with
the reason and the condition for reverting it. They are shadcn's, documented by shadcn, and are not restated here.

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

| Component            | Anatomy                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `action-sheet`       | `ResponsiveDialog` over a list of deep links, each carrying the clients it is for, plus a copy action and an aside the page fills with a QR tile from 640px                                                                                                                                                                                                                                                                                                                                                                          |
| `ambient-background` | `apps.apple.com`'s wash behind the top of its Apps and grouping pages: one layer per hero card in a box the column's width and the page's height — the artwork under the veil and the page ground, blurred and scaled, with the desaturated overlay blended at .3 — the current card's showing, crossfading as the strip pages                                                                                                                                                                                                       |
| `app-icon`           | `AspectRatio` squircle over `next/image` at the App Store's 23 % mask with its 0.5px inset stroke, a stored blur placeholder, a tinted initial tile behind it, and a view-transition name when the row is the one that morphs                                                                                                                                                                                                                                                                                                        |
| `app-row`            | `apps.apple.com`'s small lockup, and itself the link: a 64px icon, 16px to the words, the name at title-3 semibold on two lines, the subtitle at callout, a rank at title-1 when the shelf is ranked, and the View pill as the link's own words; the iOS list row with an inset hairline below `sm`                                                                                                                                                                                                                                  |
| `available-from`     | The carriers of one app as rows, the canonical one marked, each with its round mark, its version and its health, the name linking to that carrier's page and Get opening that carrier's own install sheet through `installFor`                                                                                                                                                                                                                                                                                                       |
| `category-chip`      | `apps.apple.com`'s chip: 29px, rounded at 9, white on the small shadow, a 16px glyph in the key colour before the word at headline semibold; a link on the home, a pressed-state button on browse                                                                                                                                                                                                                                                                                                                                    |
| `category-tile`      | `apps.apple.com`'s category tile: sixteen by nine, rounded at 12, the category's colour through the tint pair lightened towards the top, the glyph at the corner, the name at title-2 bold at the foot, the soft-light scrim under the pointer                                                                                                                                                                                                                                                                                       |
| `chart-card`         | `apps.apple.com`'s Top Charts card, and itself the link: rounded at 24 on the small shadow, 24px of padding, the rank at title-1 in the corner, a centred 64px icon, the name at headline semibold on two lines, the line at callout, the small pill at the foot                                                                                                                                                                                                                                                                     |
| `deferred-image`     | An image from a host the optimiser cannot reach, rendered without a source until its tile is near the viewport, with a `noscript` fallback; a server component, so a page of them costs nothing to hydrate                                                                                                                                                                                                                                                                                                                           |
| `deferred-images`    | The one observer for the page that gives every deferred image its source as it comes near the viewport, and watches for the ones a later page adds; mounted once in the layout                                                                                                                                                                                                                                                                                                                                                       |
| `empty-state`        | shadcn `Empty` with a title, a sentence and an optional way out — never a bare "nothing here"                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `feature-card`       | `apps.apple.com`'s Today card, layer for layer: the artwork on the tint at three by four, the protection layer on `protection-card`, the eyebrow at callout semibold over the title at the header role, the 80px chin on a fifth of black with the 48px lockup and a glass pill, the soft-light scrim under the pointer                                                                                                                                                                                                              |
| `footer`             | `apps.apple.com`'s footer, on a desktop alone: the locale row with a hairline between entries, the line of small print, the links row, at callout size on the footer ground; an iPhone and an iPad have the settings sheet instead                                                                                                                                                                                                                                                                                                   |
| `health-dot`         | A coloured dot with a text label beside it, never colour alone                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `hero`               | `apps.apple.com`'s product header: the publisher's colour as the ground through the tint pair, the artwork washed by `product-wash` and shaded to the foot, the 194px icon, the name as the page `h1` at the header role, the subtitle at title-2 bold, a meta line, the actions and, on a source, the ribbon; 286px from `lg` with the lockup centred                                                                                                                                                                               |
| `hero-card`          | `apps.apple.com`'s expanded-media card: the publisher's colour as the ground on a hairline border, the screenshot standing at the card's height at its own ratio — pinned to the end from `lg`, centred below — under a 40px backdrop blur masked to the words' corner, the eyebrow at the tall callout over the title at the header, the subtitle, a hairline and the 64px lockup with the transparent pill; one link over the whole card                                                                                           |
| `hero-carousel`      | `apps.apple.com`'s lead on its Apps and category pages: the expanded-media cards as a one-column shelf paged by its dots, under the ambient glow — the first card's artwork blurred at 1.5 scale behind the page's top, clipped to the column                                                                                                                                                                                                                                                                                        |
| `hero-strip`         | The hero carousel's island: the one-column strip and the ambient background, joined by which card the strip is on; the cards arrive rendered on the server                                                                                                                                                                                                                                                                                                                                                                           |
| `info-grid`          | The Information section: a `dl` that is iOS's flat list with hairlines on a phone and `apps.apple.com`'s two- and three-column grid at 24 × 20 from `lg`, the term at body in the secondary label 4px over the value at body                                                                                                                                                                                                                                                                                                         |
| `intent-link`        | A link that has no look of its own and prefetches when a pointer, the focus or a finger reaches it, rather than on sight; every card, row and inline link is one, and the bars' own destinations are not                                                                                                                                                                                                                                                                                                                             |
| `lightbox`           | `ResponsiveDialog` holding one screenshot at full size, named by what it shows                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `lockup-columns`     | The App Store's Top Free shelf: a `shelf` whose children are columns of three `app-row`s, snapping per column, numbered across the columns when ranked                                                                                                                                                                                                                                                                                                                                                                               |
| `news-card`          | `apps.apple.com`'s event card: the date above the card in the key colour, the card white and rounded at 17 on the small shadow, its media sixteen by nine on the item's colour through the tint pair with the artwork covering it and the title at title-3 over the shaded foot, and the app the item names in the chin as an `app-row` outside the link                                                                                                                                                                             |
| `notice-gate`        | A dismissible notice for one label class, with a glyph, under the hero and inside the page as the App Store's own; remembered in localStorage, and it fails towards showing again rather than towards silence                                                                                                                                                                                                                                                                                                                        |
| `offline-banner`     | A capsule of thick glass with a glyph and one sentence, in a status region that is empty while there is a network; it has its room under the title, then stays in sight under the bars as the page scrolls, and lies under every one of them                                                                                                                                                                                                                                                                                         |
| `page-title`         | Every hub page's large title at the large-title role, starting 20px from the top of a phone's screen or 8 under its clock, 96 on an iPad and 36 on a desktop, with 11px below — the `h1`, an optional lede at body and an optional trailing control beside it from `sm`; an accessory, the store pill, stands at the end of the title itself on a phone and an iPad and gives way before the title does                                                                                                                              |
| `pagination`         | Previous, next and the count for the directory, as links so a crawler follows them; the end that has nowhere to go is a disabled `span`; one page renders none                                                                                                                                                                                                                                                                                                                                                                       |
| `permissions`        | `Card` per group, each row a name and a sentence — never an entitlement key, which `@altshelf/core/permissions` translates first                                                                                                                                                                                                                                                                                                                                                                                                     |
| `report-link`        | A quiet link to the issue form, with the source prefilled                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `ribbon`             | `apps.apple.com`'s information ribbon: a `dl` of subhead semibold labels in capitals over title-1 bold tabular values with a subhead line under each, 4px apart, a snap strip on a phone and spread from `lg`, each item optionally scoped to the stores it is true for                                                                                                                                                                                                                                                              |
| `screenshots`        | Tabs per device over a shelf of `next/image` at one height — 312px on a phone, 563 from `lg`, rounded at 17 with the inset stroke — each opening the lightbox, with the devices named at body over a hairline under the strip as the App Store does                                                                                                                                                                                                                                                                                  |
| `search-field`       | `InputGroup` with a debounce, reporting the query once the typing settles                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `section-header`     | `apps.apple.com`'s title-action-wrapper: the title at title-2 bold and the one link that opens the whole list — iOS's See all at the right on a phone, the title as the link with a 12px chevron that moves a pixel under the pointer from `sm` — a lede at body 3px beneath, 13px to the shelf                                                                                                                                                                                                                                      |
| `search-card`        | `apps.apple.com`'s search result, and itself the link: the card colour rounded at 28 on the medium shadow with 16 inside, the 48px icon beside the name at headline bold over the line under it, the View pill at the end, and under the row three of the phone's screenshots in thirds at 8 apart — the tablet's in halves when those are all there are, none for a sensitive app                                                                                                                                                   |
| `segmented`          | `ToggleGroup` that cannot empty itself: `apps.apple.com`'s segmented control — a 30px pill on the secondary fill, the chosen segment `material-thumb`, the words at body semibold — that scrolls on a phone, or the sidebar's rows with a glyph each                                                                                                                                                                                                                                                                                 |
| `sensitive`          | The blur over flagged artwork, lifted per element and per page by a glyph control whose words are read out, and shown where a hero or a card has room; the blur comes from `html[data-nsfw]` in CSS, so it is never briefly absent                                                                                                                                                                                                                                                                                                   |
| `settings-sheet`     | Everything a reader can set: appearance, language, store, sensitive content, dismissed notices and the site's own pages. A drawer on a phone and a dialog elsewhere, with a Close, opened by a row of the store picker or of the sidebar                                                                                                                                                                                                                                                                                             |
| `share-button`       | The platform's share sheet where there is one, the clipboard where there is not, with a word in a live region; `glass` over a hero, `outline` on the page; the word hidden below `lg`                                                                                                                                                                                                                                                                                                                                                |
| `shelf`              | `apps.apple.com`'s shelf-grid: a focusable column-flow grid on `shelf-cols-*`, `shelf-gap-*` and `shelf-rows-*`, bleeding 15px for shadows and masked over that bleed from `lg`, with 28 × 64 paddles on glass that go away at either end, the dots pill at the foot from `xl`, and the strip running under the gutter to the screen edge below `lg`                                                                                                                                                                                 |
| `sidebar`            | `apps.apple.com`'s navigation in a floating pane of glass, never collapsible: 12px from the window beside a desktop's page, or filling an iPad's panel. The store switcher at its head — the small mark and the name, then the store menu — a search field on a plain fill, the destinations with key-colour glyphs, a source's own pages as a group named for it, the categories worth a row, and the settings at its foot                                                                                                          |
| `sidebar-panel`      | An iPad's sidebar: a sheet of thick glass from the start edge, 12px in on every side and 300px wide, that a round glass button in the top bar opens. It has a Close, and closes on Escape, on a press outside and on any link or search inside it                                                                                                                                                                                                                                                                                    |
| `source-card`        | A `chart-card` for a publisher: the round mark, the name, how many apps it carries, the trust badge, the health dot and the flags; its link carries `data-trust` and `data-health`                                                                                                                                                                                                                                                                                                                                                   |
| `source-icon`        | The round mark a source gets, where an app gets a squircle                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `source-url-chip`    | The feed address with a copy control that says so afterwards                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `store-menu`         | The sidebar lockup's menu: `apps.apple.com`'s platform switcher with the store filter behind it — "for every store ⌄", the store said in weight — a UI SDK menu of every store and the five of them with the current one checked; it writes the cookie and asks for the page again                                                                                                                                                                                                                                                   |
| `store-icon`         | A store as an app's icon, 24 or 36px at the iOS mask: AltShelf's own mark on its ink ground for every store, and the store's glyph on the key colour for the rest                                                                                                                                                                                                                                                                                                                                                                    |
| `store-picker`       | The store switcher as a sheet: a radio group of the switcher's stores, each with its icon, its full name, the one line on what Get does with it and a 22px check, then what the caller adds. The arrows move the check; a press, Space or Enter chooses and closes, and the focus returns to what opened it. Its button is a pill of glass at the end of a page's title on a phone and an iPad, with the store's icon at 24px and its name, which it drops where the title leaves less than 164px; in the settings it is a plain row |
| `store-switch`       | `segmented` bound to the store preference; it writes `html[data-store]` so rows hide in CSS rather than by re-rendering                                                                                                                                                                                                                                                                                                                                                                                                              |
| `text`               | Publisher copy at body on 18px leading: clamped with a control to expand, linkified conservatively, carrying `lang` when the feed said what language it is                                                                                                                                                                                                                                                                                                                                                                           |
| `tab-bar`            | iOS 26's floating tab bar: a glass capsule of four tabs with Search as a round glass button beside it — a glyph over a word at an iPhone's foot, the word alone across the top of an iPad, where the sidebar's button stands at the start. The current tab is a plain fill, its word semibold and its glyph in the key colour                                                                                                                                                                                                        |
| `trust-badge`        | `Badge` naming what a reviewer decided, worded as information rather than as a verdict                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `whats-new`          | The latest version's notes through `text` at three lines, the version and its date at body in the secondary label in a column at the end from `lg`, and the Version history link as the section's own link; a version with no notes says so                                                                                                                                                                                                                                                                                          |
| `wordmark`           | The source's name as a lockup, splitting across two elements, named explicitly because an accessible-name computation would join them without the space                                                                                                                                                                                                                                                                                                                                                                              |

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
