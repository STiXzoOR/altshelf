# button

**Diverges:** six variants the registry does not ship — `pill`, `filled`, `glass`, `tinted`, `dark` and `tint` — two
sizes — `pill` and `pill-sm` — and the press translate removed from the base.

The button is UI SDK's `Button` (ADR 0049), named `button` through `slotted` in `lib/slot.ts`. A link in `render` stays
a link to a reader, where Base UI called it a button.

**Why:** `pill`, `filled` and `dark` are `apps.apple.com`'s `.get-button` (spec §20.6): `pill` is `.gray`, the key
colour as words on 6 % of itself, 10 % under the pointer, 7 % pressed, the alphas a third higher in dark; `filled` is
`.blue`, the key colour under white, a shade darker under the pointer; `dark` is `.transparent-on-light`, black at a
quarter for artwork that is light; `tint` is AltStore's own, the publisher pair inverted on a tinted hero, where every
one of Apple's four would vanish into a ground we do not know. `glass` and `tinted` are the redesign's (redesign §4.2,
ADR 0045): `glass` is clear glass under white words, for a control on a publisher's artwork, and `tinted` is the key
colour as glass, for the primary action. The sizes are the redesign's pill, 30px tall and 28 on a desktop with a 15px
word on every device and an `::after` that answers a finger over 44px, and the chart card's `--subhead-bold` pill. Every
one is ordinary utility classes on the tokens ADR 0042 declares; the two materials are `@utility material-clear` and
`material-tinted` in `globals.css`.

Luma's base carries `active:translate-y-px`. On the App Store nothing moves under a press — the ground darkens (§20.7) —
so the base here does not. The App Store's pills transition `background-color` alone, 150ms out and 200 under the
pointer. The two glass ones transition `filter`, 150ms, because their ground is the material's and not the button's.

**What was removed, and why it should not come back.** `soft` (the key colour on a tenth) became `pill` at the App
Store's own alphas. `tint-outline` — an outline in the tint's foreground beside `tint` — went when the secondary control
on a hero became `glass`, which is what the App Store's expanded-media card draws beside its lockup. The `get`,
`get-blue`, `get-muted` and `get-glass` names went earlier still: the shape is a pill and the label is a prop.

**Revert when:** never. All of them are product controls, not workarounds.
