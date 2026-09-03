# Code style

Read this before writing a function signature or pulling a value out of an object. Both rules here are enforced by
`lint/altshelf-style.mjs` and both were established in the maintainer's next-apps monorepo before this project existed,
which is why they arrive fully formed rather than as suggestions.

## Every object type in a signature is declared and referenced by name

An anonymous `{ … }` in a parameter or a return position cannot be imported, extended or renamed. A caller who needs it
re-types it by hand, and then there are two copies that drift.

### GOOD

```ts
export interface FetchedBytes {
  bytes: Uint8Array
  lastModified: string | null
}

export async function fetchBytes(io: Io, url: string): Promise<FetchedBytes> {
  // …
}
```

### BAD

```ts
export async function fetchBytes(io: Io, url: string): Promise<{ bytes: Uint8Array; lastModified: string | null }> {
  // …
}
```

The exception is a signature that is itself a member of an already-named type — an event map, or a structural mirror of
an external API such as `getViewport(params: { scale: number })`. There the surrounding type is the name, so the inline
members are already reachable.

Enforced by `altshelf-style/no-inline-object-type`.

## Object destructuring needs a reason

Two reasons exist. A real default, because it has to be written somewhere. A `...rest` filter, because it cannot be
expressed any other way. Everything else reads better through the object: `manifest.variants` says where the value came
from and `const { variants }` does not, and the difference matters most in a long function where the declaration has
scrolled off.

### GOOD

```ts
const fetched = await fetchBytes(io, url)
return { bytes: fetched.bytes, url }
```

```ts
// A real default.
const { variant = 'default' } = props

// A rest filter, which needs destructuring.
const { className, ...rest } = props
```

### BAD

```ts
const { bytes, lastModified } = await fetchBytes(io, url)
```

```tsx
export function Button({ label, onPress }: ButtonProps) {
  return <button onClick={onPress}>{label}</button>
}
```

Array destructuring is untouched: it has no member-path alternative. Only PascalCase-named functions are treated as
components, so a callback with a framework-shaped parameter bag — a `.map`, a render prop, a tRPC procedure — is left
alone.

Enforced by `altshelf-style/no-object-destructuring`.

## Why these are lint errors rather than a convention

Both conventions predate the rules and both kept losing, because destructuring and inline object types are the
overwhelming default in public React and TypeScript. A line in a document loses to that. A lint error does not.
