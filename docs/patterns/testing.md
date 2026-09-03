# Testing

Read this before writing a test, and before wondering where an existing one lives.

## Tests are not colocated

`__tests__/` mirrors the source tree inside each workspace. End-to-end tests live in `apps/web/__e2e-tests__` with their
snapshots beside them, and repository-wide convention tests live in `apps/web/__tests__/conventions` and
`lint/__tests__`.

### GOOD

```text
packages/ui/src/components/button.tsx
packages/ui/__tests__/components/button.test.tsx
```

### BAD

```text
packages/ui/src/components/button.tsx
packages/ui/src/components/button.test.tsx
```

## vitest and `vi`, from the shared preset

Configuration comes from `tooling/vitest`: jsdom for the app and the UI package, node for the libraries, `globals` on,
and workers capped at three. The cap is deliberate — uncapped jsdom workers starve the editor on a laptop.

### GOOD

```ts
import { jsdomProject } from '@altshelf/vitest-config/jsdom'
```

### BAD

```ts
export default defineConfig({ test: { environment: 'jsdom', maxWorkers: 16 } })
```

## Mock HTTP with MSW, never by replacing `fetch`

MSW intercepts at the network layer, so the code under test uses the real client, the real headers and the real error
paths. Replacing `fetch` tests the mock.

### GOOD

```ts
const server = setupServer(http.get('https://example.test/source.json', () => HttpResponse.json(fixture)))
```

### BAD

```ts
globalThis.fetch = vi.fn().mockResolvedValue({ json: async () => fixture })
```

## A test asserts a behaviour, not that the code ran

### GOOD

```ts
it('maps a PAL version to kind pal', () => {
  expect(versionKind(palVersion)).toBe('pal')
})
```

### BAD

```ts
it('parses', () => {
  const result = parseFeed(body, { url })
  expect(result).toBeDefined()
})
```

## knip: why the catalog is excluded, and when to add an ignore

`knip.json` sets `"exclude": ["catalog"]`. Without it, knip reports every catalog entry that no workspace declares yet
as unused — and the catalog deliberately carries versions ahead of their first consumer, so that a package landing in a
later milestone arrives at a version the maintainer already chose.

`ignoreDependencies` is for packages consumed only by a configuration file that knip cannot follow — a PostCSS plugin, a
Storybook framework package, a lint plugin loaded by name. Before adding an entry, check whether the dependency can
instead be made visible: a binary invoked from a `package.json` script is seen by knip, while the same binary invoked
only from a workflow file is not. Prefer the script.

### GOOD

```json
{ "scripts": { "lighthouse": "lhci autorun" } }
```

### BAD

```json
{ "ignoreDependencies": ["@lhci/cli"] }
```
