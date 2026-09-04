# AltShelf Milestone 2 — core and CLI

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** complete — merged as `feat: milestone 2 — @altshelf/core, the feed corpus and the CLI`
([#2](https://github.com/STiXzoOR/altshelf/pull/2)).

**Goal:** deliver spec §16 milestone 2 — `@altshelf/core` per spec §4 with the captured fixture corpus, and
`@altshelf/cli` with the predecessor's commands ported to TypeScript.

**Architecture:** `@altshelf/core` is a pure library. It takes bytes and a URL and returns the canonical shape; it never
opens a socket and never reads a clock. Everything that touches the network, the filesystem or time lives in
`@altshelf/cli` or, later, in the indexer. The parser is built from the inside out: the small pure modules first
(identity, dates, colours, categories, kinds, deep links), then the zod schemas that define the canonical shape, then
the normaliser that maps every observed feed variant onto it, then the corpus suite that proves it against 263 real feed
bodies captured on 2026-09-02.

**Tech Stack:** TypeScript 7, zod, json5, tsdown, vitest (node preset), pnpm catalog.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md`. Section 4 is the module contract, section 4.1 is the normalisation
table this milestone implements rule by rule, section 2 carries the ecosystem facts and the source-id and deep-link
rules. Read the section a task cites before starting it.

**Predecessor source (machine-local, another repository):** `/Users/stix/Projects/altsource`. Appendix A of the spec
maps what moves where. Do not add this path to any committed file.

**Corpus (machine-local):** `/Users/stix/Projects/altshelf-research/2026-09-02-source-landscape/feeds/` — 263 `.body`
files (37 MB), 287 `.hdr` and 287 `.meta` files, captured 2026-09-02. Task 2 brings them in.

---

## Global Constraints

Every task's requirements implicitly include this section, and the Global Constraints of the milestone 1b plan, which
still bind. The additions and repetitions that matter here:

- **No barrel files, no `index.*` file anywhere.** Every module is listed one by one in the package's `exports` map.
  `packages/core` and `packages/cli` currently export `"./*": "./src/*.ts"`; Task 1 replaces that with explicit
  per-module entries.
- **The catalog is the single version source.** A new dependency is added to `catalog:` in `pnpm-workspace.yaml` and
  referenced as `catalog:`. A workspace declares only what it imports, or knip fails.
- **`@altshelf/core` has exactly two runtime dependencies: `zod` and `json5`** (spec §4). Nothing else. No `node:fs`, no
  `node:http`, no date library.
- **`parseFeed` is pure**: no network, no clock, no filesystem, no `Math.random`. A test asserts this by calling it
  twice on the same input and comparing deep equality, and by the absence of those imports in the module graph.
- **Warning codes are never reused or renumbered.** They are the strings in spec §4.1's third column. Adding a rule adds
  a code.
- **Tests are not colocated**: `packages/core/__tests__/` mirrors `packages/core/src/`. The corpus lives at
  `packages/core/test/fixtures/feeds/` — note `test/`, not `__tests__/`, because it is data, not tests (spec §4).
- **Conventional Commits**, scopes `core`, `cli`, `docs`, `ci`, `lint` for this milestone. Subject ≤ 100 characters.
- **A pull request touching `@altshelf/core` or `@altshelf/cli` needs a changeset.** Both are published packages and the
  gate is live — `pnpm changeset status --since=origin/main` fails without one. Add it in Task 1 and update it as the
  milestone grows, or add one per task; do not leave it to the end.
- **Nothing committed may contain** a home directory, an absolute local path, a machine name, or a reference to the
  maintainer's other projects.
- The shell has `noclobber`: use `>|`. Recursive-delete commands are blocked by a safety hook.

---

## File structure

| File                                 | Responsibility                                                                     |
| ------------------------------------ | ---------------------------------------------------------------------------------- |
| `packages/core/src/source-id.ts`     | `normalizeSourceId`, `slugify` — identity, spec §2.                                |
| `packages/core/src/dates.ts`         | `parseFeedDate` — the only date tolerance in the system.                           |
| `packages/core/src/colors.ts`        | `parseTint`, `readableTint`.                                                       |
| `packages/core/src/categories.ts`    | `normalizeCategory` and the documented set.                                        |
| `packages/core/src/kinds.ts`         | `versionKind`, `appKinds`, `sourceKind`.                                           |
| `packages/core/src/deep-links.ts`    | The three client schemes and the universal link.                                   |
| `packages/core/src/schema.ts`        | zod schemas for the canonical shape; the types the monorepo uses.                  |
| `packages/core/src/warnings.ts`      | The warning code union and the collector the normaliser threads through.           |
| `packages/core/src/parse.ts`         | `parseFeed` — sniff, JSON5, normalise, return.                                     |
| `packages/core/src/normalize-app.ts` | The per-app and per-version rules of spec §4.1.                                    |
| `packages/core/src/permissions.ts`   | Entitlement and privacy dictionaries, `describeEntitlement`, `describePrivacyKey`. |
| `packages/core/src/validate.ts`      | The maintainer validator, E01–E19 and W01–W08, over the canonical shape.           |
| `packages/core/test/fixtures/feeds/` | The captured corpus, gzipped, plus `manifest.json`.                                |
| `packages/cli/src/*`                 | One module per command, plus the dispatcher and shared input handling.             |
| `THIRD_PARTY.md`                     | Attribution for the dictionaries reused under MIT.                                 |

## Interfaces between tasks

- Task 3 produces `normalizeSourceId(url: string): string` and `slugify(name: string): string`; Tasks 7, 9 and 11 use
  the first, and milestone 3's registry uses the second.
- Task 5 produces the zod schemas and the inferred types `Source`, `App`, `Version`, `News`, `Screenshot`,
  `Permissions`. Every later task imports its types from there and nowhere else.
- Task 6 produces `type WarningCode` and
  `createWarnings(): { add(code: WarningCode, detail?: string): void; list(): Warning[] }`. Tasks 7 and 8 thread one
  collector through the whole parse.
- Task 8 produces `parseFeed(input: Uint8Array | string, options: { url: string }): ParseResult` where
  `ParseResult = { source: Source; apps: App[]; news: News[]; warnings: Warning[] }`, throwing `FeedError` with a
  `reason` code only when the body is not a feed. Task 9 runs it over the corpus; Task 10 validates its output;
  milestone 3's indexer consumes it.

---

### Task 1: build wiring, explicit exports and the changeset

Milestone 1a removed the `tsdown` build from both published packages because a build with no source fails. Source
arrives in this milestone, so the wiring comes back first — otherwise every later task is written against a package that
cannot be built or published.

**Files:**

- Modify: `packages/core/package.json`, `packages/cli/package.json`
- Create: `packages/core/tsdown.config.ts`, `packages/cli/tsdown.config.ts`
- Create: `THIRD_PARTY.md`
- Create: `.changeset/m2-core-and-cli.md`
- Modify: `pnpm-workspace.yaml` (catalog entries for `zod`, `json5`, `tsdown`), `knip.json` if needed
- Create: `apps/web/__tests__/conventions/published-packages.test.ts`

**Interfaces:**

- Consumes: nothing.
- Produces: both packages build with `tsdown` and declare per-module `exports`. Later tasks add one `exports` entry per
  module they create; the test below is what forces them to.

- [ ] **Step 1: Write the failing test**

```ts
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const manifest = (name: string) => JSON.parse(readFileSync(join(root, `packages/${name}/package.json`), 'utf8'))

const PUBLISHED = ['core', 'cli']

describe('published packages', () => {
  it('are not private and carry the fields npm needs', () => {
    for (const name of PUBLISHED) {
      const pkg = manifest(name)
      expect(pkg.private, name).not.toBe(true)
      expect(pkg.license, name).toBe('MIT')
      expect(pkg.repository, name).toBeDefined()
      expect(pkg.files, name).toContain('dist')
    }
  })

  it('build with tsdown', () => {
    for (const name of PUBLISHED) {
      expect(manifest(name).scripts.build, name).toContain('tsdown')
      expect(existsSync(join(root, `packages/${name}/tsdown.config.ts`)), name).toBe(true)
    }
  })

  // A wildcard export re-creates the barrel problem one level up: nothing states the public surface, so nothing
  // can review a change to it.
  it('list every module explicitly, never through a wildcard', () => {
    for (const name of PUBLISHED) {
      const exports = manifest(name).exports as Record<string, unknown>
      expect(Object.keys(exports).length, name).toBeGreaterThan(0)
      for (const key of Object.keys(exports)) {
        expect(key, `${name} exports ${key}`).not.toContain('*')
      }
    }
  })

  it('keeps @altshelf/core to the two runtime dependencies the spec allows', () => {
    expect(Object.keys(manifest('core').dependencies ?? {}).sort()).toEqual(['json5', 'zod'])
  })

  it('attributes the reused MIT dictionaries', () => {
    const body = readFileSync(join(root, 'THIRD_PARTY.md'), 'utf8')
    expect(body).toContain('MIT')
    expect(body.length).toBeGreaterThan(200)
  })
})
```

- [ ] **Step 2: Run it and watch it fail**

Run: `pnpm --filter @altshelf/web exec vitest run --project unit __tests__/conventions/published-packages.test.ts`
Expected: FAIL — no `build` script, no tsdown config, wildcard exports, no `THIRD_PARTY.md`.

- [ ] **Step 3: Add the catalog entries and install**

Add to the `catalog:` block of `pnpm-workspace.yaml`, alphabetically: `json5`, `tsdown`, `zod`. Use the current
versions; the cooldown may require a dated `minimumReleaseAgeExclude` entry, and if it does, give it a
`remove after <ISO>` comment — the release-shape test fails on a stated date that has passed.

Then declare them: `zod` and `json5` as `dependencies` of `@altshelf/core`, `tsdown` as a `devDependency` of both
published packages. Run `pnpm install`.

- [ ] **Step 4: Write the two tsdown configs**

```ts
import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/*.ts'],
  format: ['esm'],
  dts: true,
  clean: true,
  outDir: 'dist',
  treeshake: true
})
```

`packages/cli` additionally builds its binary entry. Set `"build": "tsdown"` in both manifests, add `"files": ["dist"]`,
`"license": "MIT"`, and a `repository` field pointing at `STiXzoOR/altshelf` with the package directory.

- [ ] **Step 5: Replace the wildcard exports**

Both packages currently declare `{"./*": "./src/*.ts"}`. Replace with explicit entries. Start with the modules this
milestone creates, each pointing at the built output with a types condition:

```json
{
  "./parse": { "types": "./dist/parse.d.ts", "import": "./dist/parse.js" },
  "./schema": { "types": "./dist/schema.d.ts", "import": "./dist/schema.js" }
}
```

Every later task adds its own entry here. Because the build now exists, `moduleResolution: bundler` no longer needs the
source condition — but keep a `"development"` condition pointing at `./src/<name>.ts` if the app's dev loop needs it,
and say why in a comment in the manifest's sibling `AGENTS.md` rather than in JSON.

- [ ] **Step 6: Write `THIRD_PARTY.md`**

The entitlement and privacy dictionaries in Task 6 are reused from the predecessor's M6 work, which itself derived them
from public Apple documentation, and altsource-viewer's dictionaries are MIT. Record: what is reused, from where, under
what licence, and the full licence text or a link to it. Spec §0 "Licence" names altsource-viewer specifically.

- [ ] **Step 7: Add the changeset**

```bash
pnpm changeset
```

Select both `@altshelf/core` and `@altshelf/cli`, choose `minor` for each, and write a summary describing the milestone:
the feed format package and the command line. Commit the file it writes.

- [ ] **Step 8: Run the gate**

Run:
`pnpm --filter @altshelf/web exec vitest run --project unit __tests__/conventions/published-packages.test.ts && pnpm check && pnpm turbo run build && pnpm exec knip`
Expected: PASS. The build produces `dist/` in both packages; `dist` must already be gitignored.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "build(core): restore the tsdown build and declare every export explicitly"
```

---

### Task 2: the fixture corpus

**Files:**

- Create: `packages/core/test/fixtures/feeds/*.json.gz` (263 bodies, gzipped, named by source id)
- Create: `packages/core/test/fixtures/feeds/manifest.json`
- Create: `packages/core/scripts/import-corpus.ts` (one-shot, kept for the next capture)
- Create: `packages/core/src/test-support/corpus.ts` and its `exports` entry
- Create: `packages/core/__tests__/test-support/corpus.test.ts`

**Interfaces:**

- Consumes: `normalizeSourceId` is NOT available yet (Task 3). The import script derives the fixture name from the
  captured URL with a local copy of the rule and Task 3 replaces it; the manifest records the URL, so renaming later is
  mechanical.
- Produces: `loadCorpus(): { id: string; url: string; body: Uint8Array; status: number; contentType: string }[]` and
  `readFixture(id: string): Uint8Array`, both from `packages/core/src/test-support/corpus.ts`. Task 9 uses them.

**Ruling to apply, not to re-decide:** the bodies are stored **gzipped**. Raw they are 37 MB; gzipped they are 5.1 MB,
and they are JSON, which compresses roughly nine to one. A git repository that everyone clones should not carry 37 MB of
duplicated JSON to save a `gunzipSync` call. `readFixture` decompresses, so no test knows the difference. The `.hdr`
files are dropped — every value a test needs is in the manifest — and the `.meta` line is the source of `status`,
`contentType` and the byte length.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest'

import { loadCorpus, readFixture } from '../../src/test-support/corpus'

describe('the captured corpus', () => {
  const corpus = loadCorpus()

  it('carries every body that was captured', () => {
    expect(corpus.length).toBeGreaterThanOrEqual(260)
  })

  it('gives every entry an id, the URL it came from, and a body', () => {
    for (const entry of corpus) {
      expect(entry.id, entry.url).toMatch(/^[\w.@-]+$/)
      expect(entry.url, entry.id).toMatch(/^https?:\/\//)
      expect(entry.body.byteLength, entry.id).toBeGreaterThan(0)
    }
  })

  it('reads a fixture back byte-for-byte through the decompressing reader', () => {
    const first = corpus[0]
    expect(first).toBeDefined()
    expect(readFixture(first!.id)).toEqual(first!.body)
  })

  it('has no duplicate ids', () => {
    const ids = corpus.map((entry) => entry.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  // The largest live feed in the survey was 8.7 MB with 8,857 entries. If it is missing, the corpus is not
  // exercising the case the 16 MB cap and the dedupe rule exist for.
  it('includes the largest captured feed', () => {
    const biggest = corpus.reduce((a, b) => (a.body.byteLength >= b.body.byteLength ? a : b))
    expect(biggest.body.byteLength).toBeGreaterThan(5_000_000)
  })
})
```

- [ ] **Step 2: Run it and watch it fail**

Run: `pnpm --filter @altshelf/core exec vitest run __tests__/test-support/corpus.test.ts` Expected: FAIL — the module
does not resolve.

- [ ] **Step 3: Write the import script**

`packages/core/scripts/import-corpus.ts` takes a source directory as `process.argv[2]`, reads every `<hash>.body` with
its sibling `<hash>.meta` (tab-separated: status, url, content type, byte length, redirect count, seconds), skips
entries whose status is not 200 or whose body is empty, derives the fixture id from the URL, gzips the body at maximum
compression into `test/fixtures/feeds/<id>.json.gz`, and writes `manifest.json`:

```json
{
  "capturedAt": "2026-09-02",
  "feeds": [
    {
      "id": "cdn.altstore.io/file/altstore/apps.json",
      "url": "https://cdn.altstore.io/…",
      "status": 200,
      "contentType": "application/json",
      "bytes": 101172
    }
  ]
}
```

An id derived from a URL contains `/` and cannot be a filename: percent-encode it, or use the source id with `/`
replaced by `_`. Record which in the manifest so `readFixture` can reverse it. The manifest is the index; the filenames
are an implementation detail.

- [ ] **Step 4: Run the import**

```bash
pnpm --filter @altshelf/core exec node scripts/import-corpus.ts <the machine-local capture directory>
```

Then check the size: `du -sh packages/core/test/fixtures/feeds` should be around 5 MB, not 37 MB. If it is 37 MB the
gzip step did not run.

- [ ] **Step 5: Write `src/test-support/corpus.ts`**

`loadCorpus()` reads `manifest.json`, and for each entry decompresses `<id>.json.gz` with `zlib.gunzipSync`.
`readFixture(id)` does one. This module is the single exception to "core touches no filesystem": it is test support, it
is not exported from the package's public surface for runtime use, and a comment at the top says so. Give it its own
`exports` entry `"./test-support/corpus"` so tests import it by package name rather than by relative path.

- [ ] **Step 6: Run the test**

Run: `pnpm --filter @altshelf/core exec vitest run __tests__/test-support/corpus.test.ts` Expected: PASS, five tests.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "test(core): the captured feed corpus, gzipped, with its manifest"
```

---

### Task 3: identity, dates, colours and categories

Four small pure modules with no dependencies on each other. They are one task because each is thirty lines and a
reviewer would accept or reject them together.

**Files:**

- Create: `packages/core/src/source-id.ts`, `dates.ts`, `colors.ts`, `categories.ts`
- Create: `packages/core/__tests__/source-id.test.ts`, `dates.test.ts`, `colors.test.ts`, `categories.test.ts`
- Modify: `packages/core/package.json` (four `exports` entries)

**Interfaces:**

- Produces:
  - `normalizeSourceId(url: string): string`
  - `slugify(name: string): string`
  - `parseFeedDate(value: unknown): Date | null`
  - `parseTint(value: string): string | null` returning `#RRGGBB` uppercase
  - `readableTint(tint: string, scheme: 'light' | 'dark'): string`
  - `normalizeCategory(value: unknown): Category`, `CATEGORIES: readonly Category[]`

- [ ] **Step 1: Write the failing tests**

`normalizeSourceId` implements spec §2 verbatim: host, non-default port and path; lowercased; duplicate slashes
collapsed; trailing slash and leading `www.` removed; no scheme, query or fragment. Re-implement it from that
description — the AltStore client is AGPL and must not be consulted.

```ts
import { describe, expect, it } from 'vitest'

import { normalizeSourceId, slugify } from '../src/source-id'

describe('normalizeSourceId', () => {
  it.each([
    ['https://apps.altstore.io', 'apps.altstore.io'],
    ['https://apps.altstore.io/', 'apps.altstore.io'],
    ['https://www.apps.altstore.io/', 'apps.altstore.io'],
    ['HTTPS://Apps.AltStore.IO/Feed.json', 'apps.altstore.io/feed.json'],
    ['https://apps.altstore.io//a//b/', 'apps.altstore.io/a/b'],
    ['https://apps.altstore.io:443/x', 'apps.altstore.io/x'],
    ['https://apps.altstore.io:8443/x', 'apps.altstore.io:8443/x'],
    ['https://apps.altstore.io/x?y=1#z', 'apps.altstore.io/x'],
    ['http://apps.altstore.io/x', 'apps.altstore.io/x']
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeSourceId(input)).toBe(expected)
  })

  it('treats two spellings of one address as one source', () => {
    expect(normalizeSourceId('https://www.Example.com/feed/')).toBe(normalizeSourceId('http://example.com//feed'))
  })
})

describe('slugify', () => {
  it.each([
    ['UTM', 'utm'],
    ['Provenance EMU', 'provenance-emu'],
    ['  Spaced  Out  ', 'spaced-out'],
    ['Ünïcodé Ápps', 'unicode-apps'],
    ['a/b\\c', 'a-b-c']
  ])('slugifies %s to %s', (input, expected) => {
    expect(slugify(input)).toBe(expected)
  })

  it('produces only the characters the registry allows', () => {
    expect(slugify('!!! Weird ??? Name !!!')).toMatch(/^[a-z0-9-]+$/)
  })
})
```

`parseFeedDate` is tolerant of ISO with up to seven fractional digits, unpadded months, and plain `YYYY-MM-DD` (spec
§4). It returns `null` rather than an Invalid Date, and never throws.

```ts
import { describe, expect, it } from 'vitest'

import { parseFeedDate } from '../src/dates'

describe('parseFeedDate', () => {
  it.each([
    ['2026-09-02', '2026-09-02T00:00:00.000Z'],
    ['2026-9-2', '2026-09-02T00:00:00.000Z'],
    ['2026-09-02T12:34:56Z', '2026-09-02T12:34:56.000Z'],
    ['2026-09-02T12:34:56.1234567Z', '2026-09-02T12:34:56.123Z'],
    ['2026-09-02T12:34:56+02:00', '2026-09-02T10:34:56.000Z']
  ])('parses %s', (input, expected) => {
    expect(parseFeedDate(input)?.toISOString()).toBe(expected)
  })

  it.each([[''], ['not a date'], [null], [undefined], [{}], [Number.NaN]])('returns null for %s', (input) => {
    expect(parseFeedDate(input)).toBeNull()
  })
})
```

Write equivalent tables for `parseTint` (accepting `#RRGGBB` and bare `RRGGBB`, rejecting anything else, always
returning uppercase with the hash) and `normalizeCategory` (lowercasing, mapping the synonyms the corpus actually
contains, and falling back to `other`).

- [ ] **Step 2: Run them and watch them fail**

Run: `pnpm --filter @altshelf/core exec vitest run` Expected: FAIL — the modules do not resolve.

- [ ] **Step 3: Implement the four modules**

Port `parseTint` and `readableTint` from the predecessor's `site/src/lib/tint.mjs` (machine-local), converting to
TypeScript and keeping the behaviour identical — `readableTint` is what stops a source's brand colour being used as text
on a background it cannot contrast with. Write `normalizeSourceId`, `slugify`, `parseFeedDate` and `normalizeCategory`
fresh against the spec.

For `normalizeCategory`, derive the synonym list from what the corpus actually contains rather than guessing:

```bash
# a throwaway, not committed
node -e "…read the corpus, collect every distinct category string, print counts…"
```

Record the resulting set in a comment above the map.

- [ ] **Step 4: Run the tests**

Run: `pnpm --filter @altshelf/core exec vitest run` Expected: PASS.

- [ ] **Step 5: Add the exports entries, gate and commit**

```bash
pnpm check && pnpm turbo run build --filter=@altshelf/core && pnpm exec knip
git add -A
git commit -m "feat(core): source identity, tolerant dates, tints and categories"
```

---

### Task 4: kinds and deep links

**Files:**

- Create: `packages/core/src/kinds.ts`, `packages/core/src/deep-links.ts`
- Create: `packages/core/__tests__/kinds.test.ts`, `deep-links.test.ts`
- Modify: `packages/core/package.json`

**Interfaces:**

- Consumes: nothing.
- Produces:
  - `versionKind(version: Version): 'pal' | 'ipa' | null`
  - `appKinds(app: App): Set<Kind>`
  - `sourceKind(source: Source, apps: App[]): 'pal' | 'classic' | 'mixed'`
  - `addSourceLink(client: Client, feedUrl: string): string` for `altstore`, `altstore-pal`, `sidestore`
  - `universalLink(feedUrl: string, options?: { app?: string; version?: string }): string`

**Note on naming:** the predecessor calls these `adp` and `ipa`; the spec calls them `pal` and `ipa` (§4 `core/kinds`).
Use the spec's names. The predecessor's `inferKind` in `src/lib/kinds.mjs` is the logic to port, with `adp` renamed to
`pal`.

- [ ] **Step 1: Write the failing tests**

Spec §4: PAL when the version has a `marketplaceID` on its app and the download URL is an ADP directory, a manifest, or
an opaque path; IPA when the URL ends in `.ipa`. The predecessor additionally treats the presence of `assetURLs` as PAL,
which the corpus confirms — keep it.

```ts
import { describe, expect, it } from 'vitest'

import { versionKind } from '../src/kinds'

const version = (over: Record<string, unknown>) => ({ version: '1.0', date: '2026-09-02', ...over }) as never

describe('versionKind', () => {
  it('is ipa when the download URL ends in .ipa', () => {
    expect(versionKind(version({ downloadURL: 'https://example.com/app.ipa' }))).toBe('ipa')
  })

  it('ignores the query when looking at the extension', () => {
    expect(versionKind(version({ downloadURL: 'https://example.com/app.ipa?token=1' }))).toBe('ipa')
  })

  it('is pal when the version carries assetURLs', () => {
    expect(versionKind(version({ assetURLs: { 'app.adp': 'https://example.com/a' } }))).toBe('pal')
  })

  it.each(['https://example.com/app/manifest.json', 'https://example.com/app/', 'https://example.com/app.adp/'])(
    'is pal for the ADP shape %s',
    (downloadURL) => {
      expect(versionKind(version({ downloadURL }))).toBe('pal')
    }
  )

  it('is null when it cannot be told', () => {
    expect(versionKind(version({ downloadURL: 'https://example.com/download' }))).toBeNull()
    expect(versionKind(version({}))).toBeNull()
  })
})
```

Deep links, from the table in spec §2. The feed URL is percent-encoded into the `url` query parameter, and the universal
link is `https://altstore.io/source/<host><path>` with optional `?app=` and `&version=`.

```ts
import { describe, expect, it } from 'vitest'

import { addSourceLink, universalLink } from '../src/deep-links'

const FEED = 'https://apps.altstore.io/feed.json'

describe('addSourceLink', () => {
  it.each([
    ['altstore', 'altstore://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json'],
    ['altstore-pal', 'altstore-pal://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json'],
    ['sidestore', 'sidestore://source?url=https%3A%2F%2Fapps.altstore.io%2Ffeed.json']
  ] as const)('builds the %s link', (client, expected) => {
    expect(addSourceLink(client, FEED)).toBe(expected)
  })
})

describe('universalLink', () => {
  it('drops the scheme and keeps host and path', () => {
    expect(universalLink(FEED)).toBe('https://altstore.io/source/apps.altstore.io/feed.json')
  })

  it('carries an app and a version when asked', () => {
    expect(universalLink(FEED, { app: 'com.example.app', version: '1.2.3' })).toBe(
      'https://altstore.io/source/apps.altstore.io/feed.json?app=com.example.app&version=1.2.3'
    )
  })

  it('refuses a version without an app, because the landing page ignores it', () => {
    expect(() => universalLink(FEED, { version: '1.2.3' })).toThrow()
  })
})
```

- [ ] **Step 2: Run and watch them fail**, then implement, then run again until they pass.

- [ ] **Step 3: Gate and commit**

```bash
pnpm check && pnpm turbo run build --filter=@altshelf/core
git add -A
git commit -m "feat(core): version kinds and the client deep links"
```

---

### Task 5: the canonical shape

**Files:**

- Create: `packages/core/src/schema.ts`
- Create: `packages/core/__tests__/schema.test.ts`
- Modify: `packages/core/package.json`

**Interfaces:**

- Produces: `sourceSchema`, `appSchema`, `versionSchema`, `newsSchema`, `screenshotSchema`, `permissionsSchema`, and the
  inferred types `Source`, `App`, `Version`, `News`, `Screenshot`, `Permissions`, `Kind`, `Category`. **Every other
  module and every other workspace imports these types from here.** Nothing re-declares them.

The predecessor's `schema/*.json` (machine-local, five JSON Schema files) describes the _authoring_ shape a maintainer
writes. The canonical shape is what the parser produces after normalisation, which is stricter: no legacy keys, no
alternative spellings, dates as ISO strings, sizes as integers, screenshots as objects. Read the JSON Schemas for the
field inventory, then write zod for the canonical shape.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest'

import { appSchema, screenshotSchema, sourceSchema, versionSchema } from '../src/schema'

describe('the canonical shape', () => {
  it('accepts a minimal source', () => {
    expect(sourceSchema.parse({ id: 'example.com', name: 'Example', apps: [], news: [] })).toMatchObject({
      id: 'example.com'
    })
  })

  it('requires a version to carry a version string, a date and a download URL', () => {
    expect(() => versionSchema.parse({ version: '1.0' })).toThrow()
  })

  it('holds dates as ISO strings, not Date objects, so the shape is serialisable', () => {
    const parsed = versionSchema.parse({
      version: '1.0',
      date: '2026-09-02T00:00:00.000Z',
      downloadURL: 'https://example.com/a.ipa',
      size: 1024
    })
    expect(parsed.date).toBe('2026-09-02T00:00:00.000Z')
  })

  it('requires size to be an integer number of bytes', () => {
    const base = { version: '1.0', date: '2026-09-02T00:00:00.000Z', downloadURL: 'https://example.com/a.ipa' }
    expect(() => versionSchema.parse({ ...base, size: '1024' })).toThrow()
    expect(() => versionSchema.parse({ ...base, size: 10.5 })).toThrow()
  })

  it('holds a screenshot as an object with a device and a URL', () => {
    expect(screenshotSchema.parse({ device: 'iphone', url: 'https://example.com/1.png' })).toMatchObject({
      device: 'iphone'
    })
    expect(() => screenshotSchema.parse('https://example.com/1.png')).toThrow()
  })

  it('keeps undocumented localisation in a bag rather than dropping it', () => {
    const app = appSchema.parse({
      bundleIdentifier: 'com.example.app',
      name: 'Example',
      versions: [],
      localized: { en: { description: 'hello' } }
    })
    expect(app.localized?.en?.description).toBe('hello')
  })
})
```

- [ ] **Step 2: Run, implement, run again.** Then gate and commit.

```bash
git commit -m "feat(core): zod schemas for the canonical shape"
```

---

### Task 6: warnings and the permission dictionaries

**Files:**

- Create: `packages/core/src/warnings.ts`, `packages/core/src/permissions.ts`
- Create: `packages/core/src/data/entitlements.ts`, `packages/core/src/data/privacy.ts`
- Create: `packages/core/__tests__/warnings.test.ts`, `permissions.test.ts`
- Modify: `packages/core/package.json`, `THIRD_PARTY.md`

**Interfaces:**

- Produces:
  - `type WarningCode` — a union of exactly the codes in spec §4.1, plus `unknown-key` which carries a detail
  - `interface Warning { code: WarningCode; detail?: string; path?: string }`
  - `createWarnings(): WarningCollector` with `add(code, options?)`, `list()` returning them in insertion order and
    de-duplicated by `code + detail + path`
  - `describeEntitlement(key: string): string | null`, `describePrivacyKey(key: string): string | null`, and the
    collapse rule for unknown keys from the predecessor's M9

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, it } from 'vitest'

import { createWarnings } from '../src/warnings'

describe('the warning collector', () => {
  it('keeps insertion order', () => {
    const w = createWarnings()
    w.add('json5')
    w.add('legacy-version')
    expect(w.list().map((x) => x.code)).toEqual(['json5', 'legacy-version'])
  })

  it('records one warning per distinct unknown key, not one per occurrence', () => {
    const w = createWarnings()
    w.add('unknown-key', { detail: 'beta' })
    w.add('unknown-key', { detail: 'beta' })
    w.add('unknown-key', { detail: 'gamma' })
    expect(
      w
        .list()
        .filter((x) => x.code === 'unknown-key')
        .map((x) => x.detail)
    ).toEqual(['beta', 'gamma'])
  })

  it('keeps the same code at two different paths', () => {
    const w = createWarnings()
    w.add('size-string', { path: '/apps/0/versions/0' })
    w.add('size-string', { path: '/apps/1/versions/0' })
    expect(w.list()).toHaveLength(2)
  })
})
```

The permissions test asserts that a known entitlement and a known privacy key produce a human sentence, that an unknown
key collapses per the M9 rule rather than being shown raw, and that nothing in the dictionaries is an identifier a
person would see on screen without a description.

- [ ] **Step 2: Port the dictionaries**

From the predecessor's `site/src/data/entitlements.mjs` (133 lines) and `site/src/data/privacy.mjs` (49 lines),
machine-local. Convert to TypeScript with `as const` and a `Record<string, string>` type. Add the attribution to
`THIRD_PARTY.md`.

- [ ] **Step 3: Run, implement, run again.** Then gate and commit.

```bash
git commit -m "feat(core): the warning collector and the permission dictionaries"
```

---

### Task 7: parseFeed — sniffing, JSON5 and the source level

**Files:**

- Create: `packages/core/src/parse.ts`, `packages/core/src/feed-error.ts`
- Create: `packages/core/__tests__/parse.test.ts`
- Modify: `packages/core/package.json`

**Interfaces:**

- Consumes: `createWarnings` (Task 6), the schemas (Task 5), `normalizeSourceId` (Task 3).
- Produces: `parseFeed(input, { url }): ParseResult` handling everything above the app array, and `FeedError` with a
  `reason` of `'empty' | 'not-json' | 'html' | 'not-a-feed'`. Task 8 fills in `normalizeApp`.

- [ ] **Step 1: Write the failing test**

The facts this implements are in spec §2: 35 feeds return HTML with status 200, 4 have trailing commas the clients
accept. Sniff the body; never trust the content type.

```ts
import { describe, expect, it } from 'vitest'

import { FeedError } from '../src/feed-error'
import { parseFeed } from '../src/parse'

const URL = 'https://example.com/feed.json'
const bytes = (s: string) => new TextEncoder().encode(s)
const minimal = JSON.stringify({ name: 'Example', apps: [] })

describe('parseFeed', () => {
  it('accepts a UTF-8 byte-order mark', () => {
    expect(parseFeed(bytes(`﻿${minimal}`), { url: URL }).source.name).toBe('Example')
  })

  it('accepts leading whitespace', () => {
    expect(parseFeed(bytes(`\n\n  ${minimal}`), { url: URL }).source.name).toBe('Example')
  })

  it('parses JSON5 and says it had to', () => {
    const result = parseFeed(bytes('{ name: "Example", apps: [], /* c */ }'), { url: URL })
    expect(result.source.name).toBe('Example')
    expect(result.warnings.map((w) => w.code)).toContain('json5')
  })

  it('does not warn about json5 for ordinary JSON', () => {
    expect(parseFeed(bytes(minimal), { url: URL }).warnings.map((w) => w.code)).not.toContain('json5')
  })

  it('throws with reason html when the body is a web page served as 200', () => {
    expect(() => parseFeed(bytes('<!DOCTYPE html><html><body>nope</body></html>'), { url: URL })).toThrow(FeedError)
    try {
      parseFeed(bytes('<!DOCTYPE html><html></html>'), { url: URL })
    } catch (error) {
      expect((error as FeedError).reason).toBe('html')
    }
  })

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['not json at all', 'not-json'],
    ['[1,2,3]', 'not-a-feed'],
    ['{"unrelated":true}', 'not-a-feed']
  ])('throws for %s with reason %s', (body, reason) => {
    try {
      parseFeed(bytes(body), { url: URL })
      throw new Error('should have thrown')
    } catch (error) {
      expect((error as FeedError).reason).toBe(reason)
    }
  })

  it('computes the id from the fetch URL, not from the body', () => {
    const result = parseFeed(bytes(JSON.stringify({ identifier: 'lies', name: 'X', apps: [] })), {
      url: 'https://WWW.Example.com/feed.json'
    })
    expect(result.source.id).toBe('example.com/feed.json')
  })

  it('keeps a differing sourceURL for display and warns', () => {
    const result = parseFeed(bytes(JSON.stringify({ name: 'X', apps: [], sourceURL: 'https://other.test/f.json' })), {
      url: URL
    })
    expect(result.source.sourceURL).toBe('https://other.test/f.json')
    expect(result.warnings.map((w) => w.code)).toContain('source-url-mismatch')
  })

  it('is pure: the same input twice gives deeply equal output', () => {
    expect(parseFeed(bytes(minimal), { url: URL })).toEqual(parseFeed(bytes(minimal), { url: URL }))
  })
})
```

- [ ] **Step 2: Run, implement, run again.**

Sniffing order: empty or whitespace-only → `empty`. A body whose first non-whitespace character is `<` → `html`.
Otherwise try `JSON.parse`; on failure try JSON5 and add the `json5` warning; on failure → `not-json`. A parsed value
that is not an object, or an object with neither `apps` nor `name`, → `not-a-feed`.

- [ ] **Step 3: Gate and commit**

```bash
git commit -m "feat(core): parseFeed sniffs the body and normalises the source level"
```

---

### Task 8: the normalisation rules

Every row of spec §4.1 that concerns an app or a version. This is the heart of the milestone.

**Files:**

- Create: `packages/core/src/normalize-app.ts`
- Create: `packages/core/__tests__/normalize-app.test.ts`
- Modify: `packages/core/src/parse.ts` (call it), `packages/core/package.json`

**Interfaces:**

- Consumes: the schemas, the warning collector, `parseFeedDate`, `parseTint`, `normalizeCategory`.
- Produces: `normalizeApp(raw: unknown, context: NormalizeContext): App | null`, returning `null` for an entry that
  cannot be an app at all, and `normalizeApps(raw: unknown[], context): App[]` which additionally applies the
  duplicate-bundle rule.

- [ ] **Step 1: Write one failing test per rule**

There are fourteen app-level and version-level rules in spec §4.1. Write one `describe` per rule, named after its
warning code, each with at least one case that triggers it and one that does not. The full table is in the spec; the
codes are:

`legacy-version`, `legacy-and-versions`, `legacy-permissions`, `legacy-screenshots`, `screenshot-shape`,
`marketplace-id-number`, `size-string`, `tint-no-hash`, `date-format`, `duplicate-bundle`, `category`, `localized-keys`,
`unknown-key`.

Two worked examples to set the shape; write the rest to match.

```ts
import { describe, expect, it } from 'vitest'

import { createWarnings } from '../src/warnings'
import { normalizeApp, normalizeApps } from '../src/normalize-app'

const context = () => ({ warnings: createWarnings(), baseUrl: 'https://example.com/feed.json' })

describe('legacy-version', () => {
  it('synthesises one version from the legacy top-level keys', () => {
    const ctx = context()
    const app = normalizeApp(
      {
        bundleIdentifier: 'com.example.app',
        name: 'Example',
        version: '1.2.3',
        versionDate: '2026-09-02',
        versionDescription: 'Fixed things',
        downloadURL: 'https://example.com/a.ipa',
        size: 1024
      },
      ctx
    )
    expect(app?.versions).toHaveLength(1)
    expect(app?.versions[0]).toMatchObject({ version: '1.2.3', size: 1024 })
    expect(ctx.warnings.list().map((w) => w.code)).toContain('legacy-version')
  })
})

describe('legacy-and-versions', () => {
  it('lets versions[] win and drops the legacy keys', () => {
    const ctx = context()
    const app = normalizeApp(
      {
        bundleIdentifier: 'com.example.app',
        name: 'Example',
        version: '1.0.0',
        downloadURL: 'https://example.com/old.ipa',
        versions: [{ version: '2.0.0', date: '2026-09-02', downloadURL: 'https://example.com/new.ipa', size: 2048 }]
      },
      ctx
    )
    expect(app?.versions).toHaveLength(1)
    expect(app?.versions[0]?.version).toBe('2.0.0')
    expect(ctx.warnings.list().map((w) => w.code)).toContain('legacy-and-versions')
  })
})

describe('duplicate-bundle', () => {
  it('keeps the first occurrence and drops later ones', () => {
    const ctx = context()
    const apps = normalizeApps(
      [
        { bundleIdentifier: 'com.example.app', name: 'First', versions: [] },
        { bundleIdentifier: 'com.example.app', name: 'Second', versions: [] }
      ],
      ctx
    )
    expect(apps).toHaveLength(1)
    expect(apps[0]?.name).toBe('First')
    expect(ctx.warnings.list().map((w) => w.code)).toContain('duplicate-bundle')
  })
})
```

- [ ] **Step 2: Run, implement rule by rule, run again after each.**

Work down the table in order. After each rule, run the file — a rule that breaks an earlier rule's test is the signal
that two rules are fighting, and the spec's order is the tie-breaker.

- [ ] **Step 3: Gate and commit**

```bash
pnpm check && pnpm --filter @altshelf/core exec vitest run
git commit -m "feat(core): the feed normalisation rules and their warnings"
```

---

### Task 9: the corpus suite

The milestone's acceptance criterion: 100 % of fixtures parse with expected warnings.

**Files:**

- Create: `packages/core/__tests__/corpus.test.ts`
- Modify: `packages/core/test/fixtures/feeds/manifest.json` (expected kind, app count and warnings per fixture)
- Create: `packages/core/scripts/refresh-corpus-expectations.ts`

**Interfaces:**

- Consumes: `loadCorpus` (Task 2), `parseFeed` (Tasks 7 and 8), `sourceKind` (Task 4).
- Produces: nothing later tasks import.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest'

import { parseFeed } from '../src/parse'
import { sourceKind } from '../src/kinds'
import { FeedError } from '../src/feed-error'
import { loadCorpus, expectations } from '../src/test-support/corpus'

const corpus = loadCorpus()

describe('the captured corpus', () => {
  it('is not empty, so a broken loader cannot make this suite vacuous', () => {
    expect(corpus.length).toBeGreaterThanOrEqual(260)
  })

  it.each(corpus.map((entry) => [entry.id, entry] as const))('parses %s', (id, entry) => {
    const expected = expectations()[id]
    if (expected?.throws !== undefined) {
      expect(() => parseFeed(entry.body, { url: entry.url })).toThrow(FeedError)
      return
    }
    const result = parseFeed(entry.body, { url: entry.url })
    expect(result.apps.length, `${id} app count`).toBe(expected?.apps)
    expect(sourceKind(result.source, result.apps), `${id} kind`).toBe(expected?.kind)
    expect([...new Set(result.warnings.map((w) => w.code))].sort(), `${id} warnings`).toEqual(expected?.warnings)
  })

  it('parses the overwhelming majority of what the ecosystem actually serves', () => {
    const thrown = corpus.filter((entry) => {
      try {
        parseFeed(entry.body, { url: entry.url })
        return false
      } catch {
        return true
      }
    })
    // Bodies that are not feeds at all — a 200 that is really an error page — are expected to throw. Anything
    // beyond that is a parser gap, not an ecosystem fact.
    expect(thrown.length / corpus.length).toBeLessThan(0.2)
  })
})
```

- [ ] **Step 2: Generate the expectations, then read them**

`refresh-corpus-expectations.ts` runs the parser over every fixture and writes the `expected` block into
`manifest.json`. **Generate once, then read the diff before committing.** A generated expectation that nobody looked at
asserts only that the code does what it currently does. Look in particular at: every fixture expected to throw (is it
really not a feed?), every fixture with zero apps, and every distinct warning code and how many fixtures carry it.

Write what you found into the commit message: how many fixtures parse, how many throw and why, and the warning
histogram. That paragraph is the evidence for the acceptance criterion.

- [ ] **Step 3: Run the suite**

Run: `pnpm --filter @altshelf/core exec vitest run __tests__/corpus.test.ts` Expected: PASS, 260-plus cases.

- [ ] **Step 4: Commit**

```bash
git commit -m "test(core): every captured feed parses with the warnings the manifest expects"
```

---

### Task 10: the maintainer validator

**Files:**

- Create: `packages/core/src/validate.ts`
- Create: `packages/core/__tests__/validate.test.ts`
- Modify: `packages/core/package.json`

**Interfaces:**

- Consumes: the schemas, `versionKind`, `parseFeedDate`, the URL helpers.
- Produces: `validateSource(source: Source, apps: App[], news: News[]): Diagnostic[]` where
  `Diagnostic = { code: string; severity: 'error' | 'warning'; message: string; path: string }`, `code` being `E01` to
  `E19` and `W01` to `W08`.

Port `src/lib/validate.mjs` (214 lines, machine-local) — the predecessor's maintainer validator — onto the canonical
shape. Its rules are already numbered; keep the numbering exactly, because those codes appear in existing output and in
the registry workflow's pull request comments. Where a rule tested something normalisation now guarantees, keep the code
and make the rule assert the canonical invariant instead of the raw one, and say so in a comment.

- [ ] **Step 1: Write one test per code.** Each of E01–E19 and W01–W08 gets a case that triggers it and one that does
      not. The predecessor's `test/lib/validate*.test.mjs` (machine-local) is the behaviour to preserve; read it and
      re-express each case as a vitest test over the canonical shape.

- [ ] **Step 2: Run, implement, run again.** Then gate and commit.

```bash
git commit -m "feat(core): the maintainer validator over the canonical shape"
```

---

### Task 11: the CLI foundation

**Files:**

- Create: `packages/cli/src/bin.ts`, `dispatcher.ts`, `inputs.ts`, `format.ts`, `version.ts`
- Create: `packages/cli/__tests__/dispatcher.test.ts`, `inputs.test.ts`, `format.test.ts`
- Modify: `packages/cli/package.json` (the `bin` field and per-command `exports`)

**Interfaces:**

- Produces: `run(argv: string[], io: Io): Promise<number>` returning an exit code, where
  `Io = { stdout(text: string): void; stderr(text: string): void; cwd: string; env: Record<string, string | undefined>; fetch: typeof fetch }`.
  **Every command takes `Io`**, so tests never touch the real filesystem, network, clock or process. This is the single
  most important decision in the CLI: the predecessor's commands reach for globals, and porting them without this seam
  makes them untestable.

Port from the predecessor's `src/cli/*.mjs` and `bin/altsource.mjs` (machine-local, 756 lines across 14 modules). The
predecessor's `test/cli/*.test.mjs` is the behaviour to preserve.

- [ ] **Step 1: Write the failing tests** — the dispatcher routes a known command, reports an unknown one with a
      non-zero exit code and a usage line, `--help` and `--version` work without a subcommand, and `inputs` resolves a
      path argument against `Io.cwd` rather than `process.cwd()`.

- [ ] **Step 2: Run, implement, run again.** Then gate and commit.

```bash
git commit -m "feat(cli): the dispatcher, argument handling and output formatting"
```

---

### Task 12: the content commands

**Files:**

- Create: `packages/cli/src/commands/app.ts`, `news.ts`, `build.ts`, `adp.ts`
- Create: `packages/cli/__tests__/commands/app.test.ts`, `news.test.ts`, `build.test.ts`, `adp.test.ts`

**Interfaces:**

- Consumes: `Io` (Task 11), `@altshelf/core`'s schemas, parser and validator.
- Produces: four command modules registered with the dispatcher.

These are the commands that read and write a source's content tree: adding an app, adding a news item, building the feed
and its assets, and inspecting an ADP archive. Port from the predecessor's `src/cli/{app,news,build,adp}.mjs` and
`src/lib/{content,build,adp,adp-archive,assets,images,png}.mjs`, machine-local.

- [ ] **Step 1: Write the failing tests**, one per command, driving them through `Io` with an in-memory filesystem stub
      so nothing writes to disk.

- [ ] **Step 2: Run, implement, run again.** Then gate and commit.

```bash
git commit -m "feat(cli): the app, news, build and adp commands"
```

---

### Task 13: the pipeline commands

**Files:**

- Create: `packages/cli/src/commands/sync.ts`, `release.ts`, `status.ts`, `validate.ts`, `check-links.ts`,
  `federate.ts`, `serve.ts`
- Create: one test file per command under `packages/cli/__tests__/commands/`

**Interfaces:**

- Consumes: `Io`, `@altshelf/core`.
- Produces: the remaining commands, and with them the complete port.

Port from the predecessor's `src/cli/*.mjs` and
`src/lib/{sync,release,status,links,upstream,github,http,ipa,plist,state,altstore-api}.mjs`, machine-local. Every
network call goes through `Io.fetch` and is mocked with MSW in tests — never by replacing `fetch` (see
`docs/patterns/testing.md`).

- [ ] **Step 1: Write the failing tests.** The predecessor's `test/cli/*.test.mjs` and `test/lib/*.test.mjs` carry the
      behaviours; re-express them. Count them as you go: the acceptance criterion is that the predecessor's 197 test
      cases' behaviours re-exist, so keep a running list of which predecessor test maps to which new test, and put the
      mapping in the commit message.

- [ ] **Step 2: Run, implement, run again.** Then gate and commit.

```bash
git commit -m "feat(cli): the sync, release, status, validate, links, federate and serve commands"
```

---

## Milestone acceptance

Spec §16 milestone 2. Both must hold:

- [ ] **100 % of fixtures parse with expected warnings** — Task 9's suite is green over every captured body, and the
      fixtures that throw are individually accounted for in the manifest as not-a-feed rather than as parser gaps.
- [ ] **The predecessor's 197 test cases' behaviours re-exist as vitest tests** — with the mapping recorded, so the
      claim can be checked rather than believed.

And the standing gates: `pnpm check`, `pnpm test`, `pnpm exec knip`, `pnpm turbo run build`, CI green on the pull
request.

## Deferred out of this milestone

- **Publishing to npm.** Milestone 1b removed `publish` from `release.yml` because the packages had no build. The build
  returns in Task 1, so the publish step can return too — but `NPM_TOKEN` is not set, and turning publishing back on is
  the maintainer's call. Raise it at the end of the milestone; do not enable it silently.
- **The registry, the database and the indexer** — milestone 3.
- **`packages/core/schema/*.json`** — the JSON Schemas for editor autocompletion of authoring files move with the
  registry in milestone 3 (spec Appendix A puts them in both `packages/core/schema` and `packages/registry/schema`).
