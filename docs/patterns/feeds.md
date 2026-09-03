# Feeds

Read this before touching the parser or adding support for something a feed does. The contract is spec section 4;
section 3 of `docs/research/2026-09-02-source-landscape/report.md` catalogues the variance that made these rules
necessary.

## Every variant is mapped to the canonical shape at the parser boundary

Nothing downstream of parsing sees a variant. Schemas, the database, the interface and the public API all speak one
shape. A conditional about a feed's dialect anywhere but the parser is a bug.

### GOOD

```ts
// core/parse maps every spelling onto one field
const identifier = raw.bundleIdentifier ?? raw.bundleID ?? raw.bundleId
```

### BAD

```tsx
const identifier = app.bundleIdentifier ?? app.bundleID
```

## A variant is repaired and warned about; only a non-feed throws

Feeds in the wild carry byte-order marks, leading whitespace, JSON5 comments, trailing commas, and HTML error pages
served with a 200. A parser that throws on any of those hides a quarter of the ecosystem. Repair what can be repaired,
record it in `warnings`, and throw only when the body is not a feed at all.

### GOOD

```ts
return { source, apps, news, warnings: [{ code: 'W03', message: 'trailing comma in apps[]' }] }
```

### BAD

```ts
if (body.startsWith('﻿')) throw new Error('invalid JSON')
```

## Adding support for a new variant

1. Add the real body to the fixture corpus rather than writing a synthetic one — the corpus is captured traffic, and a
   synthetic fixture only tests what you already believed.
2. Write the failing test first, asserting the canonical output and the warning it should produce.
3. Map the variant inside the parser module that owns that field.
4. Snapshot the warnings. A change in warnings is a change in behaviour and belongs in the pull request.

## A warning code is never reused or renumbered

Warning and error codes appear in the maintainer validator's output and in the registry workflow's pull request
comments. Renumbering one silently changes what an old comment meant. Add the next code; never recycle a retired one.
