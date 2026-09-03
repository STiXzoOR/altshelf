# button

**Diverges:** two variants the registry does not ship — `soft` and `glass`.

**Why:** `soft` is the key colour on a wash of itself, which is what the App Store's desktop Get control is, and `glass`
is a control over a publisher's screenshot, whose ground we cannot know. Neither exists in Luma, and both are ordinary
utility classes — `bg-primary/10`, `bg-white/25 backdrop-blur-sm` — adding no token and no length.

**What was removed, and why it should not come back.** There was a `pill` variant. It was `default` plus `uppercase`,
because Luma's button base is already `rounded-4xl` — `calc(0.625rem * 2.6)`, 26px, on a control 32px tall — so the
registry's own button _is_ the App Store's Get pill. A `Pill` component wrapped that variant and was deleted with it
(ADR 0037). A Get label inside a row that is already the link is `buttonVariants({ size: 'sm' })` on a `span`; anywhere
it is a control of its own it is `<Button>`.

The `get`, `get-blue`, `get-muted` and `get-glass` names went earlier. Those were named when the key colour was Apple
blue and the control said "Get"; the shape is a pill and the label is a prop.

**Revert when:** never. Both are product controls, not workarounds.
