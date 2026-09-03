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

## The iOS measurements are milestone 4's, not something to invent

The type scales, component anatomy, shadow values and the measured gutters come from the design pass recorded in the
spec, and they land with the storefront in milestone 4. Until then the design document names milestone 4 as the owner of
those sections and stops. Do not fill them in with plausible numbers: a wrong measurement that looks authoritative is
worse than an empty section that says who owns it.
