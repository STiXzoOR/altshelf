# Reviewing a storefront component

AltShelf's interface is the App Store's design language, built in shadcn and Tailwind. It is not a reproduction of the
Astro site, and there is no pixel gate — §0's Fidelity row records why. What replaces the gate is this: every storefront
component is reviewed in Storybook, in both schemes, at the sizes it actually renders at.

## The rule

**Reach for a shadcn value before inventing one.** A radius is `rounded-*`. A control height is a `size` the button
already has. A gap is a spacing step. A colour is a token. When the App Store's own value and a shadcn step disagree,
the step wins and the difference goes unremarked, because a scale with one exception per component is a lookup table
wearing a scale's name.

The exception is colour. Token values are measured, because the brand is the one thing a framework default cannot
supply. A publisher's colour is the second half of that exception: it reaches a page through the `--tint` and
`--tint-foreground` pair, set as an inline `style` by `tintPair` on a hero, a feature card without artwork or a news
card, and through nothing else (ADR 0040). A row, a chip, a link or a run of text painted in a publisher's colour is a
defect; a hero painted in the key colour when the feed carried a tint is one too.

## What the Astro site is still for

Content, layout and behaviour. What appears on a screen, in what order, at which breakpoint, and what happens when it is
pressed. Read `$ALTSOURCE_DIR/site/src/components/<Name>.astro` for those, and ignore its stylesheet.

The path is machine-local and must never enter a commit.

## The three sizes

The App Store is three interfaces, not one that shrinks. A component is reviewed at all three or it is not reviewed.

| Size    | Range         | What the App Store does there                                                      |
| ------- | ------------- | ---------------------------------------------------------------------------------- |
| Phone   | below 640px   | Tinted full-bleed rows, a tab bar, sheets that come up from the bottom             |
| Tablet  | 640–1023px    | The phone's anatomy in a wider column; sheets become centred dialogs               |
| Desktop | 1024px and up | The apps.apple.com lockup: a sidebar, small rows in a grid, no chrome at the edges |

## The checklist

Per component, before it is committed:

- [ ] A story, with representative data from the fixture corpus.
- [ ] Both schemes, through addon-themes. Not "it looks fine in light".
- [ ] All three sizes above.
- [ ] No axe violations in its test.
- [ ] Every string is a prop. §18 keeps translatable text out of components.
- [ ] Every part carries `data-slot`.
- [ ] Behaviour comes from the primitive, not from a hand-written keyboard handler.

## Reaching for a value

### GOOD

```tsx
// The scale decides. A reader who knows shadcn already knows what this renders.
<Item className='rounded-lg p-4 gap-3'>
  <ItemMedia variant='image'>
    <AppIcon app={app} />
  </ItemMedia>
</Item>
```

### BAD

```tsx
// Traced from another implementation. Every one of these is a value nothing else in the product shares.
<div className='rounded-[20px] p-[14px_16px] gap-[12px] min-h-[87px]'>
  <img className='size-[59px] rounded-[13px]' />
</div>
```

## Strings

### GOOD

```tsx
// The caller supplies the words. Milestone 5 adds `[locale]` and this component needs no change.
export function EmptyState(props: { title: string; body: string }) {
  return <Empty>{props.title}</Empty>
}
```

### BAD

```tsx
export function EmptyState() {
  return <Empty>No apps found</Empty>
}
```

## What is not reviewed here

Pixel differences from any other implementation. If a corner is 10px where something else drew 20, that is the scale
doing its job.
