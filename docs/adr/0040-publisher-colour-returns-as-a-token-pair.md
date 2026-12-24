---
title: Publisher colour returns as a token pair
status: accepted
date: 2026-09-04
decision:
  `globals.css` declares `--tint` and `--tint-foreground`, defaulting to the key colour pair. A page sets both on the
  element that paints a publisher's colour, from the oklch value the parser stored, with a foreground chosen to reach
  AA. They paint the hero of a source and an app, a feature card without artwork and a news card, and nothing else.
  `@theme` gains `--radius-icon`, the iOS icon mask ratio. The other six names ADR 0036 removed stay removed.
spec: docs/specs/2026-09-02-altshelf-design.md#195-publisher-colour-and-the-icon-mask
amends: 0036
---

## Context

ADR 0036 removed `--tint` and `--on-tint` with five other names of our own, on the maintainer's instruction that there
is `--accent` and there is `--primary`. Its consequences paragraph was honest about the cost: app rows lost the
publisher's colour, the storefront read as one product rather than a hundred publishers' colours in a list, and that
visible change was "the strongest single reason someone might want the decision back".

Milestone 6 shipped, the user compared the hub against the App Store and the old Astro site, and asked for the App
Store's layout. Two things about that layout depend on publisher colour. The product hero on `apps.apple.com` is the
app's own colour, full-bleed, with white text; AltStore's app header on a phone is the same. A news card in the AltStore
format carries a `tintColor` the publisher chose for it. Without a way to paint either, the hero is the key colour on
every page and every publisher looks like AltShelf.

The reason 0036 gave for removing `--tint` in particular was `readableTint`: a runtime contrast computation per row, per
scheme, to make an untrusted colour safe to read as _text_. That reason does not apply to a ground. A ground needs one
foreground that reaches AA on it, decided once per page on the server, and the tint itself is never text.

The user's words on 2026-09-04, asked whether the hero may carry the publisher's colour: "screw forbids from now on,
just make sure all adhere to shadcn and tailwind and proper oklch conversion. Fine to define custom tokens if they are
for third party so we have consistency."

## Decision

- `packages/ui/src/styles/globals.css` declares `--tint` and `--tint-foreground` in `:root` and `.dark`, both equal to
  `--primary` and `--primary-foreground` in that scheme, and maps them in `@theme inline` as `--color-tint` and
  `--color-tint-foreground`. `bg-tint` and `text-tint-foreground` are ordinary utilities.
- `apps/web/lib/tint.ts` exports `tintPair(tint)`: given the canonical oklch string the parser stored, it returns the
  ground and white as the foreground, with the tint moved along L towards black until white reaches 4.5:1 on it.
  (Amended 2026-12-24: its chroma then comes down to what sRGB holds at that lightness and hue, through `fitToSrgb`.
  Kept whole, it often left sRGB, and a browser on such a screen clips it and turns the hue: Delta's violet read
  magenta.) Either white or black reaches AA on any colour, so a rule that tried black second would never darken
  anything, and a pale tint would get a dark-text hero, which the App Store never shows. It uses `parseTint`, `contrast`
  and `toOklchParts` from `@altshelf/core/colors`.
- A page sets the pair as an inline `style` on the element that paints it. The element is one of three: the hero of a
  source or an app, a feature card whose app has no screenshot, a news card. Rows, chips, pills, links and text stay on
  the theme; the Get pill is the key colour as words on a tint of itself everywhere, as every App Store pill is.
- `@theme` declares `--radius-icon: 22.37%`, and `rounded-icon` is the corner of every app icon at every size. It is a
  ratio of the element, not a length, so the stylesheet test's "derived from `--radius`" guard exempts a percentage.
- `stylesheet.test.ts` names the three as the exception to "the vocabulary is shadcn's"; `token-contrast.test.ts` holds
  the pair to AA at its defaults; `token-oklch.test.ts` carries their sRGB values; `pnpm design:sync` publishes them in
  `DESIGN.md` and `brand.css`.

The six other names — `--footer`, `--ribbon`, `--material`, `--sheet-wide` and the two type scales — stay removed, for
the reasons 0036 gave. This record amends 0036 rather than superseding it.

## Consequences

A source page and an app page carry the publisher's colour on the hero, in both schemes, and the rest of the page is
AltShelf's. The storefront reads as the App Store does: every publisher's colour where the publisher is the subject, one
product everywhere else.

Contrast is decided once per page on the server rather than per row at runtime, which is the part of 0036's objection
that still holds and is honoured. A tint that is too light for white text is darkened, so a publisher's pale yellow
becomes a deeper yellow behind white words rather than illegible words on the publisher's exact colour. That is a
visible departure from the feed, and it is the same one AltStore makes.

`brand.css` and `DESIGN.md` now carry two tokens whose published values are defaults rather than measurements, which the
design document says in words beside them.
