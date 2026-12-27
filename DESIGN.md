---
version: alpha
name: AltShelf
description: An App Store-style hub over every public AltStore source. Generated from packages/ui globals.css.
omitted:
  - section: components
    reason: The Components section describes them in words. They have no tokens of their own.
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
  warning: oklch(0.52 0.13 55)
  warning-tint: oklch(0.75 0.16 75 / 0.16)
  border: oklch(0 0 0 / 0.12)
  input: oklch(0 0 0 / 0.15)
  ring: oklch(0.48 0.0855 198.88)
  tint: oklch(0.48 0.0855 198.88)
  tint-foreground: oklch(1 0 0)
typography:
  sans:
    fontFamily: system-ui, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif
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

This file is published at `https://altshelf.app/design.md`, beside `https://altshelf.app/brand.css` — its colours as a
plain stylesheet, in both schemes, as a desktop has them. Everything else, the darker page of a phone and an iPad
included, is in this document alone. Anyone building something on-brand can load those two URLs without reading this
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

A source may carry its own brand — STiX Apps has its own icon and wordmark, and a site of its own shows them — but a
source brand decorates a shelf inside AltShelf; it never replaces the shelf. The chrome stays AltShelf's so that moving
between sources feels like moving between rooms in one building. A publisher's colour is painted in exactly one kind of
place: the hero that is about that publisher, or that publisher's app, and the cards that carry their artwork.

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
| `accent`                     | `oklch(0 0 0 / 0.09)`                 | `oklch(1 0 0 / 0.16)`                | a selected row                                      |
| `accent-foreground`          | `oklch(0 0 0 / 0.88)`                 | `oklch(1 0 0 / 0.92)`                | text on it                                          |
| `destructive`                | `oklch(0.6542 0.2321 28.66)`          | `oklch(0.6633 0.2236 28.29)`         | iOS red, never the only signal                      |
| `warning`                    | `oklch(0.52 0.13 55)`                 | `oklch(0.82 0.14 75)`                | a label that warns: mature, tweaked, jailbreak      |
| `warning-tint`               | `oklch(0.75 0.16 75 / 0.16)`          | `oklch(0.8 0.15 75 / 0.16)`          | the ground those words lie on                       |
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
| `scrim`                      | `oklch(0 0 0 / 0.32)`                 | `oklch(0 0 0 / 0.55)`                | behind every overlay                                |
| `tint`                       | as `primary`                          | as in light                          | a publisher's colour, set per page (ADR 0040)       |
| `tint-foreground`            | as `primary-foreground`               | as in light                          | text on it, chosen to reach AA                      |

Rules that hold:

- A colour appears in a component as a token, never as a literal. A literal is a colour that has left the design system:
  it cannot be themed and it will not appear here.
- Dark is not light inverted. `card` is lighter than `background` in both: white on a light grey page, and a grey a step
  above the page in dark.
- The dark page follows the chrome. It is black under the iPhone's and the iPad's, as in the iOS App Store, and
  `oklch(0.1957 0 0)` under the desktop's, as on `apps.apple.com`. The card goes with it: `oklch(0.2393 0 0)` on black,
  and the table's value on the desktop. The light page is one ground everywhere.
- Every foreground and background pair the interface paints reaches WCAG AA in both schemes, and
  `apps/web/__tests__/conventions/token-contrast.test.ts` holds the pairs. Two measured values are held to 3:1 instead
  and are enumerated there with their reasons; `prefers-contrast: more` lifts the secondary label further.
- **A publisher's colour flows through `--tint` and `--tint-foreground` and nothing else.** The parser stores a feed's
  `tintColor` as canonical oklch; a page calls `tintPair` from `apps/web/lib/tint.ts`, which answers the ground and a
  foreground that reaches AA on it — white, over the tint darkened at its own hue until white reads on it, with no more
  chroma than sRGB holds there — and sets both as an inline `style` on the one element that paints them. That element is
  a hero, an editorial card, or a news card. Rows, chips, links and text stay on the theme; the pill is the key colour
  as words on a tint of itself on every page, whatever the publisher chose. The published defaults above are the key
  colour pair, which is what a page with no publisher colour shows. Text on the tint is solid, never dimmed with
  opacity: the pair guarantees AA for solid white only, and white at 80 % over a ground that just passes composites to
  about 3:1. The quieter lines are quieter by size and weight. A product header and an editorial card are the exception,
  because both lay a shade over the tint: their quieter lines are white at 80 %, a card's eyebrow at 85, and their
  controls clear glass. A control on a bare tint is an outline in the foreground; never glass, which sits at 3:1 there,
  and never the key colour, which vanishes on a ground that is the key colour.
- Over artwork whose colour nobody can predict — a screenshot, an icon blurred into a header — the words are white on a
  shade to black, and the pill is clear glass: `text-white`, `to-black/72`, `material-clear`. That is the one place a
  fixed colour is right, because the ground under it is not ours. Clear glass carries 35 % of black inside its own
  shape, so white words on it reach AA over white art under the shade a card or a header lays there, 62 % and 72 % of
  black.

## Typography

One family: the platform UI stack, `system-ui` first, so nothing downloads before text renders. The wordmark is drawn,
not typeset: "AltShelf" in M PLUS Rounded 1c ExtraBold, as one outline in `packages/ui/src/brand/wordmark.tsx`, so no
page loads a font for it. It is a name, the same in every language, and it takes the colour of the words around it. A
source's own lettering, such as STiX's in Chakra Petch, belongs to single-source mode, which is milestone 8's.

The scale is eleven roles, and each has two sizes: iOS's under the iPhone and iPad chromes, and the desktop's own under
the desktop's. A component names the role and never a size, so it says nothing about the device. All are in `rem`, and
Dynamic Type is honoured by one declaration — `:root { font: -apple-system-body }` on iOS — so every size follows the
reader's chosen text size. That root is 17 px at iOS's default setting, so every rem in `globals.css` is times
`--rem-scale`, 16/17 there and 1 elsewhere, and an iPhone paints the sizes below. The weight stays `font-*`: 700 on a
title and 600 on everything else that is emphasised.

Three roles are set a little tighter, at both sizes: `text-header` and `text-large-title` at `-0.014em`, and
`text-title-2` at `-0.008em`. The role carries it, so a component adds no `tracking-*` of its own; the product's name in
its header is the exception, at `-0.02em`, and so is an eyebrow in capitals, at `0.02em`.

| Role               | iPhone and iPad | Desktop | Where                                                    |
| ------------------ | --------------- | ------- | -------------------------------------------------------- |
| `text-header`      | 28 / 32         | 34 / 40 | a product's name; a card's headline, 28 on a desktop too |
| `text-large-title` | 34 / 41         | 28 / 34 | the page title                                           |
| `text-title-1`     | 20 / 25         | 22 / 26 | the ribbon's figures; a rank                             |
| `text-title-2`     | 22 / 28         | 20 / 26 | a section's title; a tile's and a news card's            |
| `text-title-3`     | 16 / 21         | 15 / 20 | a row's name; the sidebar's rows                         |
| `text-headline`    | 15 / 20         | 13 / 16 | a smaller name; a badge                                  |
| `text-body`        | 15 / 20         | 15 / 22 | the pill's word; publisher text and every paragraph      |
| `text-callout`     | 13 / 17         | 13 / 17 | a row's subtitle; an eyebrow; a header's meta line       |
| `text-subhead`     | 11 / 13         | 11 / 14 | the ribbon's labels                                      |
| `text-footnote`    | 10 / 12         | 10 / 13 | a tab's label; the sidebar's group labels                |
| `text-caption`     | 10 / 12         | 10 / 13 | the dots' labels; anything smaller than a footnote       |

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

| Measure                | iPhone                                             | iPad                   | Desktop                                         | App Store measured                           |
| ---------------------- | -------------------------------------------------- | ---------------------- | ----------------------------------------------- | -------------------------------------------- |
| `--gutter`             | 20 px                                              | 28 px, 40 from 900     | 40 px                                           | 16 / 25 / 40                                 |
| `--measure`            | fluid                                              | 1260 px                | 1340 px                                         | fluid to 1180 at 1440                        |
| `--dock`               | —                                                  | —                      | 260 px, the glass inset 12 px inside it         | 260, 25                                      |
| Navigation             | a tab bar at the bottom, Search beside it          | a tab bar at the top   | the sidebar                                     | 49 above the home indicator                  |
| Sidebar row            | —                                                  | —                      | `h-8 rounded-md`, glyph `size-4.5`              | 207 × 30, radius 6, 15 type                  |
| Vertical rhythm        | sections `gap-8`                                   | `gap-8`                | `gap-10`                                        | 32 / 40                                      |
| Product header         | `min-h-100`, stacked and centred                   | `min-h-85`             | `min-h-71.5`, words centred                     | 400 / 340 / 286, from the top of the screen  |
| Header icon (app)      | `size-32 rounded-icon`                             | `size-40 rounded-icon` | `size-48.5 rounded-icon`                        | 128 / 160 / 194                              |
| Header icon (source)   | as an app's                                        | as an app's            | as an app's                                     | —                                            |
| Row icon               | `size-14 rounded-icon`                             | same                   | same                                            | 56 in a list; 48 in a card, 64 under a title |
| Row ground             | none; a hairline from the words on                 | same                   | same                                            | 74 tall, 76 on a desktop                     |
| Lockup grid            | one column, no gap between rows                    | `grid-cols-2 gap-x-7`  | `grid-cols-3 gap-x-7`                           | 28 between columns                           |
| Shelf                  | `shelf-gap-4`, `bleed`                             | `shelf-gap-6`, `bleed` | `shelf-gap-6`, `bleed`                          | whole cards, never a cut                     |
| Lockup columns (shelf) | `shelf-cols-11/10`, three rows                     | `shelf-cols-2`         | `shelf-cols-3`, `2xl:shelf-cols-4`              | the "Top Free" shelf                         |
| Editorial card         | `min-h-110` in a hero, `min-h-100` on Today, `p-5` | the same, `p-6`        | the same                                        | headline 28 / 32, screenshots 136 wide       |
| Chart card grid        | `grid-cols-2 gap-3`                                | `grid-cols-3 gap-4`    | `grid-cols-4 gap-6`, `xl:grid-cols-5`           | 5 across at 1440                             |
| Chart card shelf       | `shelf-cols-11/5`                                  | `shelf-cols-3`         | `shelf-cols-4`, `xl:shelf-cols-5`               | 5 across at 1440                             |
| Category tile          | `h-26`, `grid-cols-2 gap-3`                        | `grid-cols-3`          | `grid-cols-4 gap-4`, `xl:grid-cols-5`           | 104 tall                                     |
| Chart card             | `Card` `p-4 gap-2`, icon `size-14`                 | same                   | same                                            | 192 square, 57 icon, 24 pad                  |
| Screenshot             | `h-78 w-auto rounded-xl`                           | same                   | `h-136 w-auto rounded-2xl`                      | one height, 539 at 1440                      |
| Screenshot gap         | `gap-3`                                            | `gap-3`                | `gap-5`                                         | 12 / 20                                      |
| Ribbon                 | snap strip, item `min-w-24`                        | snap strip             | spread, `justify-between`                       | scrolls below 1024                           |
| Information            | inset list, `bg-card rounded-2xl px-4`             | same                   | `grid-cols-2 gap-x-5 gap-y-6`, `xl:grid-cols-3` | 1 col / 3 cols at 24 × 20                    |
| News card              | `shelf-cols-1`, `aspect-4/5`, art 3:2              | `grid-cols-2`          | `grid-cols-3`                                   | a Today story card                           |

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

| Material               | What it is                                                                         | Where                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `material-glass`       | a translucent fill, a hairline edge, a light rim, and no blur                      | round buttons on the page, chips, search fields, segmented tracks                          |
| `material-glass-thick` | the bar's glass, thick enough that what is behind it is a tint and not a shape     | a surface with words to read: sheets, dialogs, popovers, menus, toasts and the product bar |
| `material-bar`         | the same over a 22 px blur, with the thinnest fill its words read on over any page | the tab bar, its Search, the sidebar and a shelf's paddles, which things scroll behind     |
| `material-clear`       | a thin white fill on 35 % black, under white words, and no blur                    | a control on artwork: Get, Add and the round buttons on a header or a card                 |
| `material-tinted`      | the key colour as a gradient, with a rim and a glow, and no blur                   | the primary action, and nothing beside it                                                  |
| `material-thumb`       | a solid fill a step above the track                                                | the chosen segment                                                                         |

**Only what floats over something that moves blurs it** (2026-12-25): the bars, the overlays, the product bar, the
offline banner and a shelf's paddles. A phone makes every blur again for each frame of a scroll, and Apps had 37 of
them. Glass that stands still on its ground is the same fill, edge, rim and shadow with no filter.

Glass frosts only what is painted inside its backdrop root: the nearest ancestor with an opacity, a filter, a mask, a
clip, a blend or a backdrop filter of its own. Past that ancestor it shows the page sharp, through its tint. Four rules
keep the root the page:

1. An overlay renders in the browser's top layer, never inside the header, the card or the bar that opened it.
2. No glass inside glass. A control inside a glass panel is a plain fill.
3. No `z-index` wrapper around a header's content. The wash comes first in the document instead, so the glass on the
   header frosts it.
4. Never animate `opacity` on a glass element or on anything around one. The frost goes out while it fades, so move it,
   scale it, or fade a layer inside it.

Every overlay is thick glass. A dialog, a popover and a menu grow from 95 % while their words fade in; a sheet and a
toast travel in from their edge. A word on one is `--foreground` or `--muted-foreground`, and what is chosen is said in
weight: the key colour, the red and the amber fall short of AA as words on glass, so they stay on a glyph, a field's
edge or a solid `bg-card`. One scrim lies under an overlay, however many are open: it dims the page and does not blur
it, because the glass frosts for itself (2026-12-24; until then it blurred the page as well). A dialog with another over
it is out of sight until that one closes. A phone's sheet under another steps back and darkens.

A toast says that something happened, at the top of the screen and over any sheet. It goes by itself, unless it waits
for its reader or offers something to do; then it has a Close.

Under `prefers-reduced-transparency`, and in a browser with no backdrop filter, every material that blurs is a solid
ground with the same edge and shadow. A focus ring paints beside a material's own depth, so a glass control takes no
`shadow-*` or resting `ring-*`. Under `prefers-contrast: more` it is solid with a 1 px line in the words' own colour.
The primary and the secondary label reach AA on each of those grounds, and white words reach it on clear glass's.

The keyboard's focus is a ring of 2 px in the whole of `ring`, never a share of it, which reaches 3:1 on every ground
here. On a button whose ground is the key colour it stands 2 px off, and on a publisher's artwork it is white. A round
glass button over a page has it inside, on its own glass. Under forced colours it is an outline in the reader's
highlight, and so is the ground of what is on or chosen.

## Shapes

The radii are literals in `@theme`. Up to `2xl` they are the six corners `apps.apple.com` draws: `xs` 4, `sm` 6, `md` 9,
`lg` 12, `xl` 17 and `2xl` 24 px. Above it are Luma's three, each named for what it shapes: `3xl` 28 for a menu, `4xl`
32 for a card and `5xl` 38 for the iPhone's sheet. A pill is `rounded-full` and not a step. The one shape token of our
own is `--radius-icon: 22.37%`, the ratio of an iOS icon's corner, so `rounded-icon` is the corner of every icon at
every size, an app's and a source's alike. Where the browser has `corner-shape` it is drawn as iOS draws it, a
superellipse.

| Shape                                                         | Radius                                                           |
| ------------------------------------------------------------- | ---------------------------------------------------------------- |
| App icon and source icon, any size                            | `rounded-icon`; a source icon is never a circle                  |
| Header icon tile                                              | `rounded-icon`, a 1.5 px white hairline at 14 %, a depth of 50   |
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

| Interaction             | What happens                                                                      |
| ----------------------- | --------------------------------------------------------------------------------- |
| Press a category tile   | the tile shrinks to 97 %                                                          |
| Press a pill            | its ground darkens, or its glass dims; nothing moves                              |
| Press an editorial card | the card shrinks to 98.5 % over 300 ms                                            |
| Hover a section title   | the chevron moves `translate-x-px`                                                |
| Page a shelf            | `scroll-smooth`, one viewport per press of the arrow                              |
| Open a sheet            | 400 ms on the iOS curve, from the bottom edge, with the scrim fading in           |
| Open a page             | it is there at once, on every device                                              |
| Choose a tab            | the selection moves to it over 380 ms on the iOS curve; the page is there at once |

The tab bar's selection is the only thing a view transition pictures. A page has none: Safari drops what lies behind the
clock and the address bar for the length of one, and nothing on the page can be pressed.

Under `prefers-reduced-motion` every transition is `motion-reduce:transition-none`, the shelf pages without smoothing
and the tab bar's selection does not move. A transition that carries meaning has a non-animated equivalent, not just a
shorter duration.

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

| Component            | Anatomy                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ambient`            | The page wash and the strip it follows, as one island: the current card's colour behind the top 640px of the page and under the sidebar, lit from its middle by a gradient where the card has a picture, and one veil that has become the page by 80 % of its height. It has no picture and no filter, because Safari on an iPhone paints it again for a finger that rests on a link. One layer shows at a time, and nothing fades                                                                                                                                                                                                                                                                        |
| `app-icon`           | `AspectRatio` squircle over `next/image` at iOS's 22.37 % corner with its 0.5px inset stroke, a stored blur placeholder and a tinted initial tile behind it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `art-image`          | A picture that covers its box and leaves the tree when it fails, after the one retry `deferred-images` gives it, so the box's own ground is what shows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `available-from`     | One card: the recommended copy, then a row that says how many other sources list the app and opens all of them in a dialog, which ends with why one is recommended. Each has its mark, its trust and version, its health when that is wrong, the labels of its own copy, and a Get of its own through `installFor`. “Recommended” goes under a name it has no room beside                                                                                                                                                                                                                                                                                                                                 |
| `back-link`          | Back as a link: to the reader's previous page when it is one of ours, and to the page above when it is not or the browser cannot say                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `category-chip`      | The way into a category's page: a 34px pill of glass with its word at 14 medium, answering a finger over 46                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `category-tile`      | A category as one link, 104px tall and rounded at 24: the four-corner gradient of its apps' colours, each darkened until white reads on it, two of their icons in the corner, the name at the foot. Its own colour and its glyph stand in for a category whose apps have neither                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `chart-card`         | `apps.apple.com`'s Top Charts card, and itself the link: rounded at 24 on the small shadow, 24px of padding, the rank at title-1 in the corner, a centred 64px icon, the name at headline semibold on two lines, the line at callout, the pill at the foot                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `copy-link-button`   | A round button of clear glass on a header that copies the page's address, 44 px on a phone and an iPad, with a toast that says so                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `deferred-image`     | An image from a host the optimiser cannot reach, rendered without a source until its tile is near the viewport, with a `noscript` fallback; a server component, so a page of them costs nothing to hydrate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `deferred-images`    | The one observer for the page that gives every deferred image its source as it comes near the viewport, and watches for the ones a later page adds; mounted once in the layout                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `editorial-card`     | The one card with a picture and a headline, for a hero, for Today and for what a source features: the publisher's colour lit by the app's icon, blurred and dodged into it so the hue holds and a white icon does not pale it, or a dark wash of the icon over the key colour where there is none, the upright screenshots whole and side by side, the words over a shade that rises from the foot to 62 % black, and the `lockup` in white with a clear pill. The headline is the one link, stretched over the card. `stretch` lays the picture beside the words, except on a phone, and the shade then lies across the card, fading out towards the picture                                             |
| `empty-state`        | shadcn `Empty` with a title, a sentence and an optional way out — never a bare "nothing here"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `footer`             | `apps.apple.com`'s footer, on a desktop alone: the locale row with a hairline between entries, the line of small print, the links row, at callout size on the footer ground; an iPhone and an iPad have the settings sheet instead                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `get-flow`           | Get and Add, from any row. The page has one panel for all of them: a sheet on a phone, 380px of glass beside the button on an iPad and a desktop, 10 under it. A Get is a pill on a row, clear glass on artwork, and on a header 36px tall, 28 on a desktop; its name says of what ("Get Delta"). While its store opens it turns, for four seconds at most, and a toast says which store and where to get it if nothing opened, for as long as the page is there. It asks which store only where there is a choice, else it goes straight there and is a plain button. The panel's head is its name: the icon at 52px, 40 on a desktop, the title at 17 semibold, a line at callout, the Close at the end |
| `get-panel`          | What stands under that head, every row on a solid `card` group and none on bare glass. On a phone and an iPad: the stores as a radio group, each with its icon at 36, its name, one line on what happens and a 22px check, the hairlines from the words on; "Remember my choice" with a 52 × 32 switch; one primary pill of 52px in the key colour that names the store; the footnote. On a desktop: a QR code of the page, 132px on white with the mark in its middle, drawn by `/api/qr`, then the publisher's own file and the link to copy, each with a glyph on the key colour's tint                                                                                                                |
| `health-dot`         | A coloured dot with a text label beside it, never colour alone                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `health-line`        | One quiet line under the ribbon when a source could not be read: since when, and that the page shows what it last said. Nobody can dismiss it, and a healthy source has none                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `hero`               | The product header: the icon blurred 50 into a field with half of the publisher's colour, a source's apps' colours over it from the corners, a shade from 40 to 72 % black, all of it saturated so the shade takes no colour, the icon on a hairline and a deep shadow, the name as the page `h1`, the subtitle and the meta line in white at 80 %, Get and the link to copy on clear glass, and on a phone Back in the other corner. In Safari on an iPhone and an iPad its first 64px come out of the one colour the page has above it. Mature artwork paints none of it                                                                                                                                |
| `hero-frame`         | What `hero` paints, once its colours are worked out: the browser draws it too, with a row's icon, name and Get, while an app's page is on its way                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `hero-carousel`      | The lead of Apps and of a category: the featured apps as editorial cards, one across on a phone and two elsewhere, 16 apart, with the dots under them on a pill of glass, over the page wash. An only card has the whole width, its words beside its pictures, and no dots                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `info-grid`          | The Information section: a `dl` that is a grouped card on a phone and an iPad, a row for each with its value at the end, and three columns on the page's ground on a desktop, the term at callout over the value at body                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `install-sheet`      | Add to Home Screen: the site's icon at 64px, a title, a line, and either one tinted button where the browser installs by itself or the browser's own steps, each on a row of 52px with the sign it has on the screen. "Not now" is a pill under both. It opens by itself once, from the second visit to Today, and from a card of one row on Today and in the guide                                                                                                                                                                                                                                                                                                                                       |
| `intent-link`        | A link that has no look of its own and prefetches when a pointer, the focus or a finger reaches it, rather than on sight; every card, row and inline link is one, and the bars' own destinations are not                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `lightbox`           | `ResponsiveDialog` holding one screenshot at full size, named by what it shows; a mature app's is blurred there too, unless the reader has lifted it already                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `left-out-line`      | Under a source's apps, when the reader's store leaves some out: how many are for other stores, how many nobody can tell about, in one line, and a pill for each place that shows them. One pill is named in full, "Show every store"; more are the names alone. With the count over the list it is all the source has                                                                                                                                                                                                                                                                                                                                                                                     |
| `locale-link`        | This page in another language, in the footer and the settings. It takes the page's query along when the reader reaches it, so the page itself reads no address                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `lockup`             | The one app row: a 64, 56 or 48px icon, the name at title-3 semibold on one line, the line under it at callout, what there is to know about the copy as badges beneath, in amber where it warns, a rank after the icon when the shelf is ranked, and the pill at the end. The row is the link; an action, or the control that lifts the blur on a mature icon, stands beside the link and over it. `on-colour` turns its words white over artwork                                                                                                                                                                                                                                                         |
| `lockup-strip`       | The rows of `lockup-columns`, as far as the screen shows them: the columns past its edge are drawn once the shelf is near                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `lockup-columns`     | The App Store's Top Free shelf: a `shelf` whose children are columns of three `lockup`s, one across on a phone, two on an iPad and three on a desktop with the edge of the next, snapping per column, a hairline between the rows, numbered across the columns when ranked                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `link-card`          | The way on from the end of a page: a card at 32 with a glyph on a tint of the key colour, what is there, one line about it and a chevron                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `lockup-list`        | Every app of a page that is a list: `lockup`s in one column on a phone, two at 28px apart from `sm` and three from `lg`, a hairline under each and no other gap between the rows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `news-card`          | One item of the news on the card colour: its picture at three to two on the item's own colour, and no word on it; under it who published it at 18 with the name, or the day on a source's own pages, the title over two lines as the card's link, and two lines of its words. A mature picture is behind `sensitive`, whose control stands over the link                                                                                                                                                                                                                                                                                                                                                  |
| `not-for-your-store` | Where Get would be on a header, when the reader's store can install no copy: the line that says so, and each store that can as a clear pill that switches to it, "Switch to AltStore PAL" where there is one and the names alone where there are more. Where nobody can tell which store can, the line and one such pill to its source's page, "See its source"                                                                                                                                                                                                                                                                                                                                           |
| `notice-gate`        | One dismissible line that explains the labels a page carries, with a glyph, under the hero and inside the page as the App Store's own. It is in the page the server sends, so nothing moves when the script comes; what has been dismissed is remembered in localStorage and hidden before the first paint, and it fails towards showing again rather than towards silence                                                                                                                                                                                                                                                                                                                                |
| `offline-banner`     | A capsule of thick glass with a glyph and one sentence, in a status region that is empty while there is a network; it has its room under the title, then stays in sight under the bars as the page scrolls, and lies under every one of them                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `page-message`       | A page that is not the one a reader wanted, an unknown address or one that could not be read: the mark at 64, what happened as the large title, at most a sentence, and the ways on                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `page-title`         | Every hub page's large title at the large-title role, under the day on Today, starting 20px from the top of a phone's screen or 8 under its clock, 96 on an iPad and 36 on a desktop, with 11px below — the `h1` and an optional lede at body; an accessory, the store pill, stands at the end of the title itself on a phone and an iPad and gives way before the title does; a way back, a 44px round of glass above the title, for a page under another, on a phone and an iPad                                                                                                                                                                                                                        |
| `page-top`           | The colour at a page's very top, a header's or a wash's, handed to the body, so that an iPhone shows it behind its clock and an iPad in its toolbar until the header has left. It draws nothing itself                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `pagination`         | Previous, next and the count for the directory, as links so a crawler follows them; the end that has nowhere to go is a disabled `span`; one page renders none                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `picks-card`         | The apps a source put first, as a white card of 32px corners beside an editorial card: the source's name as the eyebrow, "Picks from" it at 28 on 32, and lockups at 56 with a hairline between them; two columns of them where the card has the row to itself                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `product-bar`        | The bar a phone's product page has once its header has gone: Back, the icon at 32px, the name and Get on thick glass, faded in where it stands by the page's own scroll with no script, and always there where a browser cannot do that                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `report-link`        | A quiet link to the issue form, with the source prefilled                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ribbon`             | The facts under a header: a `dl` with a hairline between each two, a subhead label in capitals over the figure in bold with a small line under it. One swipe wide on a phone, to the screen's edge, and one row on an iPad and a desktop, whose columns are equal once each has the room its words need. A long name ends in an ellipsis                                                                                                                                                                                                                                                                                                                                                                  |
| `screenshots`        | Preview: one shelf in which every picture keeps its own shape, an iPhone's before an iPad's. A tall one is 433 px high, or 58 % of a short screen, and 500 on a desktop; a wide one is 480 px wide, or 80 % of a narrow screen, and 560 on a desktop. Each opens the lightbox. One that fails leaves the shelf, and the section goes with the last. A mature app's are blurred one by one                                                                                                                                                                                                                                                                                                                 |
| `search-card`        | One search result: the card colour rounded at 28 on the medium shadow with 16 inside, the 48px `lockup` whose link covers the card, and up to three screenshots in thirds under it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `search-field`       | The search: a plain GET form that sends its words to the results before any script runs. A fill of the label colour in the sidebar, which is glass already, and a 48px pill of glass on the Search tab and over the results of a phone and an iPad. A search that is sent is remembered on the device                                                                                                                                                                                                                                                                                                                                                                                                     |
| `search-suggestions` | What the search suggests as the reader types, in a pane of thick glass under the field and wider than it: their own searches, the categories, the apps and the sources that match, each a link. Names that are only near stand under Closest matches. It is loaded when the field is first used, and takes the plain field's place with its words, caret and focus                                                                                                                                                                                                                                                                                                                                        |
| `section-header`     | A section's title row: the title at title-2 bold and, at the row's end, the link to the whole list at title-3 in the key colour, whose name says which section; a lede at body 3px beneath, 13px to the shelf                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `segmented`          | `ToggleGroup` that cannot empty itself: a pill of glass, 42px and 36 on a desktop, the chosen segment `material-thumb` with its word a weight heavier, scrolling to the screen's edge on a phone where five segments do not fit; in a sheet or a dialog, on a solid track with no bleed                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `segmented-links`    | `segmented`'s look over links, for choices that are pages: a list's order. The current one is `aria-current`, and a reader keeps their place on the page                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `sensitive`          | The blur over flagged artwork, lifted per element and per page by a glyph control whose words are read out, and shown where a hero or a card has room; the blur comes from `html[data-nsfw]` in CSS, so it is never briefly absent                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `settings-sheet`     | Everything a reader can set: appearance, language, store, sensitive content, dismissed notices and the site's own pages. A drawer on a phone and a dialog elsewhere, with a Close, opened by a row of the store picker or of the sidebar                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `shelf`              | `apps.apple.com`'s shelf-grid: a focusable column-flow grid on `shelf-cols-*`, `shelf-gap-*` and `shelf-rows-*`, running to the edges of the screen at every width (`bleed`) and at rest in line with the content, so the next card shows in the gutter, with 28 × 64 paddles on glass from `lg` that go away at either end, and the dots pill at the foot                                                                                                                                                                                                                                                                                                                                                |
| `sidebar`            | `apps.apple.com`'s navigation in a floating pane of glass, never collapsible: 12px from the window beside a desktop's page, or filling an iPad's panel. The store switcher at its head — the small mark and the name, then the store menu — a search field on a plain fill, the destinations with key-colour glyphs, a source's own pages as a group named for it, the categories worth a row, and the settings at its foot                                                                                                                                                                                                                                                                               |
| `sidebar-panel`      | An iPad's sidebar: a sheet of thick glass from the start edge, 12px in on every side and 300px wide, that a round glass button in the top bar opens. It has a Close, and closes on Escape, on a press outside and on any link or search inside it                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `source-card`        | A `chart-card` for a publisher: its icon, the name, how many apps it carries, the trust level in words with the health dot before it, and its labels in the badges they have everywhere; its link carries `data-trust` and `data-health`                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `source-row`         | One source in the directory: its icon, its name with the mark of an official one, its trust and how many apps it has, what is wrong with it if anything, its labels, and an Add of its own beside the link. Rows with hairlines on a phone; cards with the publisher's line on an iPad and a desktop                                                                                                                                                                                                                                                                                                                                                                                                      |
| `source-icon`        | A source's icon, a squircle as an app's is, with its initial where it has none or it fails                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `source-spotlight`   | One source as a wide card: its header image beside the words, 1 to 1.2, or over them at two to one on a phone, and under no word; on a ground of four corners in its own colour and its apps', each darkened until white reads on it, under a shade of 25 to 50 % black. Its icon at 52, the eyebrow, the name as the card's link at 28 on 32, smaller on a phone and never broken inside a word, Add on clear glass, under the name on a phone, two lines of its own words, then up to five lockups at 48                                                                                                                                                                                                |
| `source-url-chip`    | The feed address with a copy control, whose tick and toast say so afterwards                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `store-icon`         | A store as an app's icon, 24 or 36px at the iOS mask: AltShelf's own mark on its ink ground for every store, and the store's glyph on the key colour for the rest                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `store-menu`         | The sidebar lockup's menu: `apps.apple.com`'s platform switcher with the store filter behind it — "for every store ⌄", the store said in weight — a UI SDK menu of every store and the five of them with the current one checked; it writes the cookie and asks for the page again                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `store-menu-panel`   | The switcher once its menu is there: the same button, and the menu it drops. It comes when the page is idle and the button is on the screen, or with the press, so a phone is never sent it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `store-picker`       | The store switcher as a sheet: a radio group of the switcher's stores, each with its icon, its full name, the one line on what Get does with it and a 22px check, then what the caller adds. The arrows move the check; a press, Space or Enter chooses and closes, and the focus returns to what opened it. Its button is a pill of glass at the end of a page's title on a phone and an iPad, with the store's icon at 24px and its name, which it drops where the title leaves less than 164px; in the settings it is a plain row                                                                                                                                                                      |
| `tab-bar`            | iOS 26's floating tab bar: a glass capsule of four tabs with Search as a round glass button beside it — a glyph over a word at an iPhone's foot, the word alone across the top of an iPad, where the sidebar's button stands at the start. The current tab is a plain fill, its word semibold and its glyph in the key colour                                                                                                                                                                                                                                                                                                                                                                             |
| `tab-bar-tabs`       | The tab bar's destinations, which answer the touch: the word and the glyph of the one under the finger are lit at once, the fill goes with the click, and both go back if no page follows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `tab-selection`      | The fill behind the tab bar's current tab, which slides to the next one as it is pressed, over 380 ms, and jumps for a reader who asked for less motion                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `text`               | Publisher copy at body on 18px leading: clamped with a control to expand, linkified conservatively, carrying `lang` when the feed said what language it is. An empty line is a margin between two paragraphs, so a fold ends in words                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `trust-badge`        | `Badge` naming what a reviewer decided, worded as information rather than as a verdict                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `versions-overlay`   | The version history over an app's page on a desktop: the glass dialog, with the list scrolling inside it. A phone and an iPad push the page of the same name                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `whats-new`          | The latest version and its date on one line at callout, then its notes through `text` at five lines, with the way to the version history at the end of the title when there is more than one; a version with no notes says so                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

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
