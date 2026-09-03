# Index files

Read this before creating any new file. The rule is absolute and mechanically enforced.

## There is no `index` file in this repository

A barrel makes one import pull a whole directory into the module graph. Most of this site's visitors are on a phone on a
cellular connection, so that shows up directly in what has to be downloaded before anything renders. Every package lists
its modules one by one in its `exports` map, and consumers import the module they actually want.

### GOOD

```json
{
  "exports": {
    "./components/button": "./src/components/button.tsx",
    "./components/icon": "./src/components/icon.tsx"
  }
}
```

```ts
import { Button } from '@altshelf/ui/components/button'
```

### BAD

```ts
// src/components/index.ts — this file may not exist
export * from './button'
export * from './icon'
```

```ts
import { Button } from '@altshelf/ui'
```

## Adding a module means editing the exports map

There is no wildcard shortcut that lets a new file appear on the public surface by existing. Add the entry, and say what
the module is for in the package's `AGENTS.md`.

### GOOD

```json
"./components/source-card": "./src/components/source-card.tsx"
```

### BAD

```json
"./components/*": "./src/components/*.tsx"
```

A wildcard re-creates the barrel's problem one level up: nothing states the surface, so nothing can review a change to
it.

## How it is enforced

The `no-index-files` rule in `lint/altshelf-style.mjs` fails the build on any file named `index` with a JavaScript or
TypeScript extension, and has tests in `lint/__tests__`. The single exempt tree is the rule's own fixture directory,
because a rule needs a bad example to test against.

The rule's reasoning is recorded in `docs/adr/0018-no-barrel-files-anywhere.md`.
