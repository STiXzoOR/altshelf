# Reviewing a storefront component

AltShelf's interface is the App Store's design language, built in shadcn and Tailwind. It is not a reproduction of the
Astro site, and there is no pixel gate — §0's Fidelity row records why. What replaces the gate is this: every storefront
component is reviewed in Storybook, in both schemes, at the sizes it actually renders at.

## The rule

**Reach for the token, and the token is the App Store's value.** Since ADR 0042 (spec §20) the theme _is_
`apps.apple.com`'s scale: `rounded-lg` is its 17 px, `shadow-sm` its `0 3px 9px`, `lg:` its 1000 px, `text-title-3` its
15 on 20. So a radius is `rounded-*`, a control height is a `size` the button already has, a gap is a spacing step, a
type size is a role utility, a colour is a token — and reaching for the step and reaching for the measurement are the
same act. A literal pixel in a component is still a defect, because it means a value the theme should carry does not;
add the token, then use it. A scale with one exception per component is a lookup table wearing a scale's name.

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

AltShelf is three interfaces, not one that shrinks, and CSS chooses between them by the class of device (redesign §4.1).
A component is reviewed on all three or it is not reviewed. `DEVICE_CLASSES`, in
`apps/web/__e2e-tests__/support/device-classes.ts`, holds the screens; the layout spec and the captures read the same
list.

| Size    | Screen                   | What is around the page                               |
| ------- | ------------------------ | ----------------------------------------------------- |
| Phone   | 390 × 844, with touch    | a floating tab bar at the foot, with Search beside it |
| Tablet  | 1180 × 820, with touch   | the same bar across the top, words alone              |
| Desktop | 1440 × 900, with a mouse | the sidebar, and a footer under the page              |

The pointer is part of the size. A 1180 px screen with a mouse is a desktop, so a review without touch looks at the
wrong chrome.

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
