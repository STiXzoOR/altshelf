---
version: alpha
name: AltShelf
description: An App Store-style hub over every public AltStore source. Generated from packages/ui globals.css.
omitted:
  - section: components
    reason: Component anatomy and its token references land with the storefront in milestone 4.
colors:
  background: oklch(1 0 0)
  foreground: oklch(0 0 0)
  card: oklch(0 0 0 / 0.05)
  card-foreground: oklch(0 0 0)
  popover: oklch(1 0 0)
  popover-foreground: oklch(0 0 0)
  primary: oklch(0.54 0.08883 198.88)
  primary-foreground: oklch(1 0 0)
  secondary: oklch(0.5753 0.01214 286.01 / 0.2)
  secondary-foreground: oklch(0 0 0)
  muted: oklch(0.9626 0.00665 286.27)
  muted-foreground: oklch(0.3588 0.01198 285.78 / 0.75)
  accent: oklch(0.5753 0.01214 286.01 / 0.16)
  accent-foreground: oklch(0 0 0)
  destructive: oklch(0.6532 0.23282 25.74)
  border: oklch(0.3588 0.01198 285.78 / 0.29)
  input: oklch(0 0 0 / 0.15)
  ring: oklch(0.54 0.08883 198.88)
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

**Milestone 4** replaces this neutral set with the measured palette from the design pass and AltShelf's key colour,
under shadcn's own token names and no others, along with the increased-contrast and reduced-transparency variants.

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

Two layers, and the boundary between them is the framework. `packages/ui/src/components` is the shadcn Luma set —
thirty-five primitives on Base UI, vendored unmodified except where `docs/ui-drift/` records a deliberate divergence,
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

| Component         | Anatomy                                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action-sheet`    | `ResponsiveDialog` over a list of deep links, each carrying the clients it is for, plus a copy action and an aside the page fills with a QR tile from 640px               |
| `app-icon`        | `AspectRatio` squircle over `next/image`, with a stored blur placeholder, a tinted initial tile behind it, and a view-transition name when the row is the one that morphs |
| `app-row`         | `Item` that is itself the link: icon, name, subtitle, and a `Get` label styled as a button rather than being one, because a control inside a link is two things to press  |
| `available-from`  | The carriers of one app as rows, the canonical one marked, each with its source's health                                                                                  |
| `category-chip`   | A pressed-state `Button` at `sm`; the browse filters are a row of them                                                                                                    |
| `empty-state`     | shadcn `Empty` with a title, a sentence and an optional way out — never a bare "nothing here"                                                                             |
| `feature-card`    | `Card` with artwork, an eyebrow, a title and an action label; the card is the link, so the label is a `span`                                                              |
| `filter-bar`      | A scrolling row of `category-chip`, generic over the value it filters on                                                                                                  |
| `footer`          | Desktop only. The note about what the stores do, and one link                                                                                                             |
| `health-dot`      | A coloured dot with a text label beside it, never colour alone                                                                                                            |
| `lightbox`        | `ResponsiveDialog` holding one screenshot at full size, named by what it shows                                                                                            |
| `nav-bar`         | Phone only. Fixed, with a material that fades in as the large title scrolls under it, a back chevron, and a title that swaps in when it does                              |
| `news-card`       | `Card` with optional artwork, a headline, a caption and a date the page has already worded                                                                                |
| `notice-gate`     | A dismissible banner for one label class, remembered in localStorage; it fails towards showing again rather than towards silence                                          |
| `permissions`     | `Card` per group, each row a name and a sentence — never an entitlement key, which `@altshelf/core/permissions` translates first                                          |
| `report-link`     | A quiet link to the issue form, with the source prefilled                                                                                                                 |
| `ribbon`          | The horizontally scrolling fact strip: version, size, requirement, date, category, each optionally scoped to a store                                                      |
| `screenshots`     | Tabs per device over a scrolling strip of `next/image`, each opening the lightbox                                                                                         |
| `search-field`    | `InputGroup` with a debounce, reporting the query once the typing settles                                                                                                 |
| `section-header`  | A heading at a chosen level with an optional "See all" link, whose accessible name names the section                                                                      |
| `segmented`       | `ToggleGroup` that cannot empty itself, in a pill row or as full-width rows                                                                                               |
| `sensitive`       | The blur over flagged artwork, lifted per element and per page; the blur comes from `html[data-nsfw]` in CSS rather than from JavaScript, so it is never briefly absent   |
| `settings-sheet`  | `ResponsiveDialog` with appearance, the note, and the about links — the phone's way to the preferences the sidebar shows on desktop                                       |
| `shelf`           | A focusable, snapping scroll strip with arrow controls out of the tab order, because the reader reaches the content with the arrow keys as the platform does              |
| `sidebar`         | Desktop only, and never collapsible. The lockup, the sections, the store switch and the appearance control; it wraps the page rather than sitting beside it               |
| `source-card`     | `Card` for a source: icon, name, trust, health, flags and how many apps it carries                                                                                        |
| `source-icon`     | The round mark a source gets, where an app gets a squircle                                                                                                                |
| `source-url-chip` | The feed address with a copy control that says so afterwards                                                                                                              |
| `store-switch`    | `segmented` bound to the store preference; it writes `html[data-store]` so rows hide in CSS rather than by re-rendering                                                   |
| `tab-bar`         | Phone only. Fixed, above the home indicator, hiding as the reader goes down and returning the moment they turn round — never under reduced motion                         |
| `text`            | Publisher copy: clamped with a control to expand, linkified conservatively, carrying `lang` when the feed said what language it is                                        |
| `theme-toggle`    | `segmented` bound to next-themes, which owns the class and the stored value                                                                                               |
| `trust-badge`     | `Badge` naming what a reviewer decided, worded as information rather than as a verdict                                                                                    |
| `wordmark`        | The source's name as a lockup, splitting across two elements, named explicitly because an accessible-name computation would join them without the space                   |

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
4. **Lucide or Radix.** Icons are Hugeicons, primitives are Base UI. Both bans are enforced by the house lint plugin.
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
| Import a primitive from Base UI                           | Reach for Radix, or for `vaul`              |
| Use a Hugeicon through the icon wrapper                   | Import from `lucide-react`                  |
| Write sentence case                                       | Write Title Case                            |
| Say "Get" and "What's New"                                | Say "Download" and "Changelog"              |
| Design the empty, loading and error states                | Ship the happy path and default the rest    |
| Give a raised surface a reason to be raised               | Add a shadow because the card looked flat   |
| Record deliberate shadcn divergence in `docs/ui-drift/`   | Change a vendored component and say nothing |
