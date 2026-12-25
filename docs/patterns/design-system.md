# Design system

Read this before changing a colour, a radius, a font or a spacing value anywhere.

## `globals.css` is the only place a token is defined

`packages/ui/src/styles/globals.css` is canonical. Tokens are declared as `:root` and `.dark` pairs, and the
`@theme inline` block is what maps them onto Tailwind utility names. Everything else that describes the design system is
generated from that file.

### GOOD

```css
:root {
  --primary: oklch(0.205 0 0);
}
.dark {
  --primary: oklch(0.922 0 0);
}
```

### BAD

```tsx
<div style={{ background: 'oklch(0.205 0 0)' }} />
```

A literal colour in a component is a token that no longer exists in the design system, cannot be themed, and will not
appear in the published design document.

## The design document's frontmatter is generated, never hand-edited

The root design document carries machine-readable tokens in its YAML frontmatter. A sync script reads `globals.css` and
rewrites that block; a test asserts the committed frontmatter equals what the generator produces, so the document and
the stylesheet cannot disagree. Editing the frontmatter by hand makes the test fail, which is the point.

### GOOD

```bash
# change the token in globals.css, then
pnpm design:sync
```

### BAD

```text
Open the design document, edit the colour in the frontmatter, commit.
```

The body of the document is hand-written and is preserved across regeneration — only the frontmatter block is rewritten.

## Record shadcn drift instead of silently diverging

shadcn is copy-in, so upstream fixes do not arrive on their own. When a component is deliberately changed away from what
the registry ships, record it in `docs/ui-drift` with the reason. `packages/ui/.shadcn-baseline.json` is the baseline
the diff runs against.

### GOOD

```text
docs/ui-drift/button.md — "Luma's default height is 8; we use 9 to match the App Store Get pill."
```

### BAD

```text
Change the component, ship it, and discover the divergence a year later while debugging an upstream fix.
```

## The measurements are the App Store's, mapped onto the scale, and written down once

The type roles, the geometry, the shadows and the motion in `DESIGN.md` were measured from `apps.apple.com` on
2026-09-04 at 390, 834 and 1440 px in both schemes, and each is recorded as the Tailwind or shadcn step that stands in
for it with the measured pixel beside it (spec §19). A component names the role — "the section title on desktop" — and
never the pixel. When Apple redesigns, the pass is run again and the tables are re-measured; a number is never edited
from memory, because a wrong measurement that looks authoritative is worse than an honest gap.

### GOOD

```tsx
// The role, from DESIGN.md's Typography table. A reader looks it up; a reviewer compares it to the App Store.
<h2 className='text-title-2 font-bold'>{props.title}</h2>
```

### BAD

```tsx
// A pixel traced from a screenshot. Nobody can say where it came from or whether it still holds.
<h2 className='text-[17px] leading-[22px] font-bold'>{props.title}</h2>
```

## Publisher colour is a token pair, never a literal

A feed's `tintColor` is stored as canonical oklch and reaches a page through `--tint` and `--tint-foreground`, set as an
inline `style` by `tintPair` on the one element that paints it (ADR 0040). The pair is declared in `globals.css` with
the key colour as its default, so a page with no publisher colour shows AltShelf's own.

### GOOD

```tsx
<header style={tintStyle(source.tint)} className='bg-tint text-tint-foreground'>
```

### BAD

```tsx
<header style={{ backgroundColor: source.tint, color: '#fff' }}>
```

## The page runs under an iPhone's bars

Safari floats the clock and its address bar over the page, and the page's art goes on under both. It paints a flat strip
there instead when it finds the wrong thing at an edge of the screen, and only real Safari shows it, on a device or in
the simulator. Measured on 2026-12-24, on iOS 27.0:

- An open popover does it, even an empty one. UI SDK makes the toasts' region one, so `ToastProvider` takes that away
  while no sheet, dialog or menu is open. A plain `fixed` element does not do it.
- A `fixed` element whose own animation has a `translate` does it, even once it is at rest. One that holds still while
  its content slides does it on the way, and once did it at rest. So the product bar fades in where it stands.
- Above a page at its top there is only the body's colour, and a colour on `html` is ignored. `PageTop` hands the
  header's or the wash's top colour to the body as `--page-top`, and `page-edge` turns it back to the ground as the
  header leaves, in one step: the body's colour is the canvas under the whole page, and a fade paints the page again for
  each colour on the way (2026-12-25). An iPad's Safari gives the same colour to its toolbar.
- A view transition that pictures the page does it for as long as it runs, so a page has none (2026-12-24, iOS 27).

### GOOD

```css
@keyframes product-bar {
  from {
    opacity: 0;
  }
}
```

### BAD

```css
/* On the fixed element or on what is in it: the page stops at the clock. */
@keyframes product-bar {
  from {
    translate: 0 -100%;
  }
}
```

## The on-screen keyboard is UI SDK's to measure

An iPhone's keyboard does not change `dvh`, and Safari knows neither `interactive-widget` nor `env(keyboard-inset-*)`.
UI SDK follows `visualViewport` and writes `data-keyboard`, `--keyboard-inset` and `--visual-viewport-*` on a dialog,
and on the viewport around a sheet. A surface that can hold a field takes its height from those. Seen on iOS 27.0,
2026-12-24:

- Safari floats its address and the keyboard's own bar between the end of the visual viewport and the keys, about 100px.
- The arrows of that bar skip a field that is scrolled out of its box, in a plain page as well. A reader scrolls to it.
- A field that takes the focus while its sheet still rises is scrolled to from the wrong place. Give the sheet
  `initialFocus='content'` and move the focus in `onOpenChangeComplete`.

### GOOD

```tsx
<div className='in-data-keyboard:max-h-(--visual-viewport-height)' />
```

### BAD

```tsx
// As tall with the keyboard up as without it.
<div className='max-h-dvh' />
```
