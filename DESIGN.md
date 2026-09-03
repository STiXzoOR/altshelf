---
version: alpha
name: AltShelf
description: An App Store-style hub over every public AltStore source. Generated from packages/ui globals.css.
omitted:
  - section: components
    reason: Component anatomy and its token references land with the storefront in milestone 4.
colors:
  background: oklch(1 0 0)
  foreground: oklch(0.145 0 0)
  card: oklch(1 0 0)
  card-foreground: oklch(0.145 0 0)
  popover: oklch(1 0 0)
  popover-foreground: oklch(0.145 0 0)
  primary: oklch(0.205 0 0)
  primary-foreground: oklch(0.985 0 0)
  secondary: oklch(0.97 0 0)
  secondary-foreground: oklch(0.205 0 0)
  muted: oklch(0.97 0 0)
  muted-foreground: oklch(0.556 0 0)
  accent: oklch(0.97 0 0)
  accent-foreground: oklch(0.205 0 0)
  destructive: oklch(0.577 0.245 27.325)
  border: oklch(0.922 0 0)
  input: oklch(0.922 0 0)
  ring: oklch(0.708 0 0)
typography:
  heading:
    fontFamily: system-ui, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif
  sans:
    fontFamily: system-ui, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif
  mono:
    fontFamily: ui-monospace, 'SF Mono', Menlo, Consolas, monospace
spacing:
  '1': 4px
  '2': 8px
  '3': 12px
  '4': 16px
  '6': 24px
  '8': 32px
rounded:
  sm: 6px
  md: 8px
  lg: 10px
  xl: 14px
  2xl: 18px
  3xl: 22px
  4xl: 26px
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

**Status: skeleton.** Milestone 1 delivers the generator, the lint and the sections below that are knowable from the
code as it stands today. The measurements from the design pass — both type scales, the layout geometry, the shadow and
material values, the motion curves and the component anatomy — land with the storefront in milestone 4. Sections owned
by milestone 4 say so and stop. They are not filled in with plausible numbers, because a wrong measurement that looks
authoritative is worse than an honest gap.

## Overview

AltShelf is the App Store on a desktop and AltStore on a phone. On a wide screen it is a sidebar, a hero and shelves of
cards; on a narrow one it is a tab bar, full-bleed artwork and sheets that rise from the bottom edge. The same component
renders both — the shell changes, the content does not.

The surface language is Luma's: round, spacious, quiet. Corners are generous, borders are hairlines, and the page is
mostly one flat ground with content resting on it rather than a stack of floating panels. There is exactly one accent
colour in the interface, and it is used for the thing you are meant to press.

A source may carry its own brand — STiX Apps has its own icon and wordmark, and its storefront shows them — but a source
brand decorates a shelf inside AltShelf; it never replaces the shelf. The chrome stays AltShelf's so that moving between
sources feels like moving between rooms in one building.

## Colors

Tokens are declared as `:root` and `.dark` pairs in `packages/ui/src/styles/globals.css` and nowhere else. The
frontmatter carries the light scheme, because the format has no theme modes; the dark values live in the table below and
in `brand.css`.

| Token                | Light                       | Dark                        |
| -------------------- | --------------------------- | --------------------------- |
| `background`         | `oklch(1 0 0)`              | `oklch(0.145 0 0)`          |
| `foreground`         | `oklch(0.145 0 0)`          | `oklch(0.985 0 0)`          |
| `card`               | `oklch(1 0 0)`              | `oklch(0.205 0 0)`          |
| `card-foreground`    | `oklch(0.145 0 0)`          | `oklch(0.985 0 0)`          |
| `popover`            | `oklch(1 0 0)`              | `oklch(0.205 0 0)`          |
| `popover-foreground` | `oklch(0.145 0 0)`          | `oklch(0.985 0 0)`          |
| `primary`            | `oklch(0.205 0 0)`          | `oklch(0.922 0 0)`          |
| `primary-foreground` | `oklch(0.985 0 0)`          | `oklch(0.205 0 0)`          |
| `secondary`          | `oklch(0.97 0 0)`           | `oklch(0.269 0 0)`          |
| `muted`              | `oklch(0.97 0 0)`           | `oklch(0.269 0 0)`          |
| `muted-foreground`   | `oklch(0.556 0 0)`          | `oklch(0.708 0 0)`          |
| `accent`             | `oklch(0.97 0 0)`           | `oklch(0.269 0 0)`          |
| `destructive`        | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `border`             | `oklch(0.922 0 0)`          | `oklch(1 0 0 / 10%)`        |
| `input`              | `oklch(0.922 0 0)`          | `oklch(1 0 0 / 15%)`        |
| `ring`               | `oklch(0.708 0 0)`          | `oklch(0.556 0 0)`          |

Rules that hold now:

- A colour appears in a component as a token, never as a literal. A literal is a colour that has left the design system:
  it cannot be themed and it will not appear here.
- Dark is not light inverted. `card` rises above `background` in dark and matches it in light, which is why cards need
  no shadow in dark mode.
- Every foreground and background pair must meet WCAG AA at its intended text size, in both schemes. Milestone 4 adds
  the conventions test that checks the pairs instead of trusting the eye; until then it is on the reviewer.

**Milestone 4** replaces this neutral set with the iOS semantic palette from the design pass, adds AltShelf's key
colour, and adds `readableTint` — the rule that decides when a source's own tint may be used for text and when it must
be darkened first — along with the increased-contrast and reduced-transparency variants.

## Typography

Three families are declared today, all system stacks, so nothing has to be downloaded before text renders: `sans` and
`heading` are the platform UI stack, `mono` is the platform monospace stack.

**Milestone 4** owns the two type scales — phone and desktop, each with large-title, title-1, title-2, title-3,
headline, body, callout, subhead, footnote and caption — together with the Dynamic Type behaviour, the `text-wrap` rules
and where tabular numbers apply. Spec section 8 is the contract. Do not invent sizes in the meantime; use the existing
Tailwind scale and expect it to be replaced.

## Layout

**Milestone 4** owns this section: the breakpoints, the measured gutters, the content maximum width, the 260 px sidebar,
the shelf geometry and the safe-area handling. Spec section 8 is the contract.

The 4-based spacing scale in the frontmatter is Tailwind's default unit, which is what the code uses today. It is not
the measured spacing of the design pass.

## Elevation & Depth

**Milestone 4** owns this section: the shadow ramp, the material and blur values, and the reasoning for why the dark
scheme carries almost no elevation. Spec section 8 is the contract.

What holds today: elevation is not decoration. A surface is raised because it is temporarily above the page — a popover,
a sheet, a dialog — and never to make a card look nicer.

## Shapes

Radii are generated from `--radius` in `globals.css` and its scale multipliers. The current values are in the
frontmatter's `rounded` group.

Rules that hold now:

- Use a scale level, never an arbitrary radius. `rounded-[17px]` is a token that escaped the system.
- Nested corners are concentric: an inner radius equals the outer radius minus the padding between them, so the curves
  stay parallel.

**Milestone 4** adds the measured values from the design pass, including the 23 % app-icon radius, the 50 % circular
source icon and the hero icon border.

## Motion

**Milestone 4** owns this section: the easing curves, the durations, the press state, the sheet contract and the
reduced-motion behaviour. Spec section 8 is the contract.

What holds today: everything animated must be acceptable when `prefers-reduced-motion` is set. A transition that carries
meaning needs a non-animated equivalent, not just a shorter duration.

## Components

**Milestone 4** owns this section. Every component in spec section 8.2 gets its anatomy, the reference it was measured
from, and a link to its story: the pill, the get-pill, the app row, the feature card, the news card, the ribbon, the nav
bar, the tab bar, the sidebar row, the sheet, the action sheet, the source card, the trust badge and the notice dialog.
The frontmatter's `omitted` list records that the `components` token group is deliberately absent until then.

What exists today is the shadcn Luma set in `packages/ui/src/components`, unmodified except where `docs/ui-drift/`
records a deliberate divergence.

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
4. **Lucide or Radix.** Icons are Hugeicons, primitives are Base UI. Both bans are enforced by the house lint plugin.
5. **Gradients or glass on every surface.** They are accents. Applied everywhere they stop meaning anything and cost
   paint time on a phone.
6. **A centred dialog on a phone.** Phones get sheets from the bottom edge. Centred dialogs are a desktop shape.
7. **A sheet without the iOS curve.** The corner radius and the grabber are what make it read as a sheet rather than a
   panel that slid up.
8. **Tinted text without `readableTint`.** A source's brand colour is chosen for a logo, not for contrast against your
   background.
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
| Import a primitive from Base UI                           | Reach for Radix, or for `vaul`              |
| Use a Hugeicon through the icon wrapper                   | Import from `lucide-react`                  |
| Write sentence case                                       | Write Title Case                            |
| Say "Get" and "What's New"                                | Say "Download" and "Changelog"              |
| Design the empty, loading and error states                | Ship the happy path and default the rest    |
| Give a raised surface a reason to be raised               | Add a shadow because the card looked flat   |
| Record deliberate shadcn divergence in `docs/ui-drift/`   | Change a vendored component and say nothing |
