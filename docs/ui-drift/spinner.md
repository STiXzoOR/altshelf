# spinner

**Diverges:** the props type is `Omit<React.ComponentProps<typeof HugeiconsIcon>, 'icon'>` where the registry ships
`React.ComponentProps<'svg'>`.

**Why:** the registry's own type is wrong for the Hugeicons variant of this component. `HugeiconsIcon` declares
`strokeWidth?: number`; an SVG element declares `strokeWidth?: string | number`. Spreading the second into the first
fails under `exactOptionalPropertyTypes`, which `tooling/typescript/base.json` turns on, so the file the CLI writes does
not compile here. Typing from the component actually being rendered is also what §4 of `docs/patterns/code-style.md`
asks for.

**Revert when:** the registry types its Hugeicons spinner from `HugeiconsIcon` rather than from `'svg'`, or Hugeicons
widens `strokeWidth`. Check on the next `pnpm ui:diff`.
