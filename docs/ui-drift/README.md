# shadcn drift ledger

shadcn is copy-in: components are vendored into `packages/ui`, not installed. That is what lets every component bend to
the App Store anatomy, and it is also why upstream fixes do not arrive on their own. This directory is where deliberate
divergence from the upstream registry is written down.

## How drift is detected

`pnpm ui:diff` compares the vendored components against the registry and prints what differs.
`packages/ui/.shadcn-baseline.json` is the baseline it runs against; `pnpm ui:baseline` refreshes it.

The baseline is a generated file and must not contain absolute local paths — the refresh script strips the
`resolvedPaths` block for exactly that reason, because this repository is destined to be public and a home directory in
a committed file is a leak.

## When to write an entry

Write one when a component is changed away from what the registry ships **on purpose**. Not for a component that has
simply not been updated yet — that is drift the diff will report anyway, and it needs no defence.

One file per component, named after it. The entry says what was changed, why, and what would have to be true for the
change to be reverted:

```markdown
# button

**Diverges:** height is `h-9` where Luma ships `h-8`.

**Why:** the Get pill is measured from the App Store at 32 px including its border, which is `h-9` with our border box.
Luma's default reads a half-step too small beside an app icon.

**Revert when:** never, unless the App Store changes the control height. This is a deliberate design decision, not a
workaround.
```

## When not to write an entry

- A component that matches upstream. Silence is the record.
- A change that should go upstream instead. Send the pull request there; a drift entry is not a place to park a bug.
- A token change. Tokens live in `packages/ui/src/styles/globals.css` and are described by the design system document,
  not here.
