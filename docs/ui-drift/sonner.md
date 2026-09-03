# sonner

**Diverges:** `theme` is cast to `NonNullable<ToasterProps['theme']>` where the registry casts to
`ToasterProps['theme']`.

**Why:** `exactOptionalPropertyTypes` is on, so `ToasterProps['theme']` resolves to
`'dark' | 'light' | 'system' | undefined` while the prop it feeds accepts no `undefined`, and the file the CLI writes
does not compile here. The value can never be undefined in any case: `useTheme()` is destructured with a `= 'system'`
default one line above.

**Revert when:** sonner's own `ToasterProps` stops admitting `undefined` for `theme`, or the registry adds the
`NonNullable` itself.
