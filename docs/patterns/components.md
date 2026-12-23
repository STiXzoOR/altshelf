# Components

Read this before adding or changing anything in `packages/ui`.

## Primitives come from UI SDK, never Radix

UI SDK (`@ui-sdk/react`) is the only primitive library (ADR 0049), and only `packages/ui` imports it. Radix, `radix-ui`,
`@radix-ui/*` and `vaul` are banned — `vaul` because it depends on Radix Dialog, which would reintroduce the library
through the back door. `pnpm ui:add` still brings a component in on Base UI: move it onto the UI SDK primitive, keeping
its name, its parts and its `data-slot`s, before committing it. The installed package carries its own documentation in
`node_modules/@ui-sdk/react/docs`; read the page for the primitive you are wrapping.

### GOOD

```tsx
import { Dialog } from '@ui-sdk/react/dialog'
```

### BAD

```tsx
import * as Dialog from '@radix-ui/react-dialog'
import { Drawer } from 'vaul'
import { Dialog } from '@base-ui/react/dialog'
```

The `no-radix` rule in `lint/altshelf-style.mjs` fails on all of these, including re-exports and dynamic imports.

## Icons come from Hugeicons, never Lucide

Lucide arrives as a shadcn default and would put two icon vocabularies in one interface. Every icon goes through the
wrapper in `packages/ui/src/components/icon.tsx`, so sizing and stroke stay consistent.

### GOOD

```tsx
import { Icon } from '@altshelf/ui/components/icon'
import { Download01Icon } from '@hugeicons/core-free-icons'

;<Icon icon={Download01Icon} />
```

### BAD

```tsx
import { Download } from 'lucide-react'
```

The `no-lucide` rule fails on any import of `lucide-react`.

## Compose classes with `cn`, and never with a template literal

`cn` merges Tailwind classes so a caller's `className` can actually override a component's default. String concatenation
produces two competing classes and the winner depends on stylesheet order.

### GOOD

```tsx
<div className={cn('rounded-lg bg-card p-4', className)} />
```

### BAD

```tsx
<div className={`rounded-lg bg-card p-4 ${className}`} />
```

## Every part of a component carries `data-slot`

`data-slot` is how a consumer targets an internal part without a class name that might change, and how tests and visual
regressions find parts. It is also how the shadcn components in `packages/ui/src` are already written.

### GOOD

```tsx
<div data-slot='app-row' className={cn('flex items-center gap-3', className)}>
  <img data-slot='app-row-icon' />
</div>
```

### BAD

```tsx
<div className='app-row'>
  <img className='app-row__icon' />
</div>
```

## No arbitrary Tailwind values

An arbitrary value is a token that escaped the design system. If a value is needed often enough to type, it belongs in
`packages/ui/src/styles/globals.css` as a token.

### GOOD

```tsx
<div className='rounded-xl p-4' />
```

### BAD

```tsx
<div className='rounded-[17px] p-[25px]' />
```

## React 19: no `forwardRef`, and no manual memoisation

`ref` is a regular prop in React 19, and the React Compiler is enabled, so hand-written `useMemo` and `useCallback`
wrappers are noise that the compiler would have done better.

### GOOD

```tsx
function Button({ ref, className, ...props }: ButtonProps) {
  return <button ref={ref} className={cn(base, className)} {...props} />
}
```

### BAD

```tsx
const Button = forwardRef((props, ref) => {
  const handler = useCallback(() => {}, [])
  return <button ref={ref} onClick={handler} />
})
```

## Adding a component

Use the CLI so the component arrives in the shape the registry ships, then adapt it: `pnpm ui:add <component>`. Record
intentional divergence from upstream in `docs/ui-drift`; `pnpm ui:diff` is what reports it. Every component gets a story
in `packages/ui/stories`, because stories are also the test and the visual-regression target.
