# AltShelf Milestone 3 — registry, database and indexer

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** complete — merged as `feat: milestone 3 — registry, database and indexer`
([#5](https://github.com/STiXzoOR/altshelf/pull/5)).

**Goal:** deliver spec §16 milestone 3 — the registry seeded with every source from the research table, the Drizzle
schema and its repository seam, and the indexer that fetches those sources on a cron and writes what it finds.

**Architecture:** three packages, layered so each is testable without the one above it. `@altshelf/registry` is data
plus a schema plus a loader — no network, no database. `@altshelf/db` owns the tables, the migrations and the only
queries in the system; everything above it reads through a repository seam rather than through Drizzle. The indexer is
the one place in the repository that opens a socket to a stranger's URL: it walks the registry, fetches under the §12
rules, parses with `@altshelf/core`, writes through `@altshelf/db`, invalidates the cache tags it touched and records
health. The data flows one way — registry → fetcher → core → db → pages — and no arrow points back.

**Tech Stack:** TypeScript 7, zod, drizzle-orm, drizzle-kit, `@neondatabase/serverless`, PGlite for tests, MSW, vitest,
pnpm catalog, Vercel cron.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md`. §5 is the registry contract, §6 the database contract, §11.3 the
health issue, §12 the fetcher's security rules. §2 carries the ecosystem facts the schema is shaped by. Read the section
a task cites before starting it.

**Seed source:** `docs/research/2026-09-02-source-landscape/sources-table.md` — 287 rows, in-repository. Every URL in it
is unique; names are not.

---

## Decisions taken before this plan

Both were put to the maintainer on 2026-09-03 and both answers are recorded here because tasks depend on them.

1. **The `origins` enum is extended, not collapsed.** The research table records provenance with fourteen tokens; spec
   §5.1 enumerates ten and omits every aggregator directory, including `ipasearch`, which is how 213 of the 287 rows
   were found. Collapsing them to `seed` would discard provenance that the milestone-6 crawler needs in order not to
   re-propose a source it cannot tell was already seen. Task 1 adds the eight missing values to the spec and writes
   ADR 0029.
2. **Slugs are name-first with a host fallback.** `slugify(name)` where it yields something; the URL host with dots as
   hyphens where it does not — 56 rows have no name and 7 more are stylised Unicode that `slugify` empties. On
   collision, a distinguishing host segment is appended, never a bare counter, because a slug is a permanent public URL
   and `quantum-source-2` tells a visitor nothing.

---

## Global Constraints

Every task's requirements implicitly include this section, and the Global Constraints of the milestone 1b and milestone
2 plans, which still bind. The additions that matter here:

- **No barrel files and no `index.*` file anywhere.** The three packages currently export `"./*": "./src/*.ts"`. Task 1
  replaces each with explicit per-module entries, as `core` and `cli` already have.
- **The catalog is the single version source.** Task 1 adds `drizzle-orm@0.45.2`, `drizzle-kit@0.31.10`,
  `@neondatabase/serverless@1.1.0` and `@electric-sql/pglite@0.5.8`. All four were published months ago, so none needs a
  `minimumReleaseAgeExclude` entry — do not add one.
- **A workspace declares only what it imports**, or knip fails.
- **The indexer is the only fetcher.** No other workspace may import `undici`, call `fetch` against a source URL, or
  resolve DNS. A conventions test enforces this.
- **The fetcher's rules are security requirements with tests, not defaults** (spec §12): HTTPS only; DNS resolved before
  connecting with private, loopback, link-local and metadata ranges refused; at most five redirects, each re-checked; a
  16 MB cap; a 15 second timeout; a fixed `AltShelf/<version> (+https://altshelf.app)` User-Agent. Relaxing one to make
  a source work is an anti-pattern named in `packages/indexer/AGENTS.md`.
- **Every write is idempotent and an unchanged content hash skips it.** Tested behaviour, not an optimisation.
- **Migrations apply cleanly from empty.** Tests run on PGlite against the real generated SQL, never against a
  hand-written test schema.
- **Pages and route handlers import the repository, never a table.** The seam is the point.
- **Tests are not colocated**: `packages/<name>/__tests__/` mirrors `packages/<name>/src/`. Registry data lives at
  `packages/registry/registry/`, which is data, not tests.
- **Conventional Commits**, scopes `registry`, `db`, `indexer`, `cli`, `web`, `docs`, `ci` for this milestone. Subject ≤
  100 characters.
- **A pull request touching `@altshelf/core` or `@altshelf/cli` needs a changeset.** Tasks 3 and 12 touch `cli`. Add the
  changeset in the task that first touches it, not at the end.
- **Nothing committed may contain** a home directory, an absolute local path, a machine name, or a reference to the
  maintainer's other projects.
- **Nothing technical on screen** still applies to anything the registry workflow posts as a pull request comment: it is
  read by humans.

---

## File structure

| File                                              | Responsibility                                                                     |
| ------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `packages/registry/src/schema.ts`                 | `registryEntrySchema`, the four value unions, `RegistryEntry`.                     |
| `packages/registry/src/load.ts`                   | `loadRegistry` — read the folder, validate, sort, return.                          |
| `packages/registry/src/lint.ts`                   | `lintRegistry` — uniqueness, slug shape, HTTPS, optional fetch; the report.        |
| `packages/registry/src/declined.ts`               | `loadDeclined`, `isDeclined`.                                                      |
| `packages/registry/schema/source.schema.json`     | JSON Schema for editor autocompletion of the entry files.                          |
| `packages/registry/registry/sources/<slug>.json`  | One file per source. Data, reviewed as data.                                       |
| `packages/registry/registry/declined.json`        | Refused source ids with a reason and a date.                                       |
| `packages/registry/scripts/seed-from-table.ts`    | One-shot generator from the research table. Committed; its output is the registry. |
| `packages/db/src/schema/*.ts`                     | One file per table, each its own export (spec §6).                                 |
| `packages/db/src/client.ts`                       | `createDb` — HTTP driver for reads, pooled for the indexer.                        |
| `packages/db/src/repository/*.ts`                 | The read seam. One module per aggregate.                                           |
| `packages/db/src/write/*.ts`                      | The upserts the indexer calls, and the canonical-listing recompute.                |
| `packages/db/src/test.ts`                         | `withTestDb` — PGlite, real migrations, per-test isolation.                        |
| `packages/db/drizzle.config.ts`                   | drizzle-kit configuration.                                                         |
| `packages/db/migrations/`                         | Generated SQL. Never hand-edited after it has been applied anywhere.               |
| `packages/indexer/src/guard.ts`                   | `assertPublicAddress` — the SSRF refusal list of spec §12.                         |
| `packages/indexer/src/fetcher.ts`                 | `fetchFeed` — the only socket to a stranger.                                       |
| `packages/indexer/src/schedule.ts`                | `nextFetchAt` — backoff from consecutive failures.                                 |
| `packages/indexer/src/run.ts`                     | `indexAll` — the run behind the cron.                                              |
| `packages/indexer/src/health.ts`                  | `healthReport` — the rows §11.3's issue lists.                                     |
| `packages/indexer/test/msw.ts`                    | Handlers serving the fixture corpus by URL, shared with other workspaces.          |
| `packages/registry/scripts/lint.ts`               | `pnpm registry:lint` — see ADR 0030.                                               |
| `packages/cli/src/commands/index-command.ts`      | `altshelf index`.                                                                  |
| `packages/cli/src/commands/health.ts`             | `altshelf health` — prints the rows §11.3's issue will carry.                      |
| `apps/web/app/api/cron/index/route.ts`            | The cron entry point. Bearer secret, not linked anywhere.                          |
| `.github/workflows/registry.yml`                  | Lints changed registry files and comments the summary on the pull request.         |
| `docs/adr/0029-origins-record-every-directory.md` | The decision taken above.                                                          |

## Interfaces between tasks

- **Task 2 produces** `registryEntrySchema` and
  `type RegistryEntry = { slug: string; url: string; trust: Trust; flags: Flag[]; origins: Origin[]; added: string; addedBy: string; notes?: string; blocked: boolean; blockedReason?: string; blockedAt?: string; group?: string }`,
  plus `loadRegistry(dir?: string): RegistryEntry[]`. Tasks 3, 4, 8 and 11 consume both.
- **Task 5 produces** the Drizzle tables as named exports — `sourcesTable`, `appsTable`, `versionsTable`, `newsTable`,
  `catalogTable`, `fetchLogTable`, `imageHealthTable` — and the inferred row types `SourceRow`, `AppRow`, and so on.
  Nothing outside `packages/db` imports a table.
- **Task 6 produces** `withTestDb<T>(fn: (db: Database) => Promise<T>): Promise<T>` and `type Database`. Every later
  database test uses it.
- **Task 7 produces** the read seam: `sources.bySlug(slug)`, `sources.all()`, `sources.due(now, limit)`,
  `apps.forSource(sourceId)`, `catalog.byBundleId(bundleId)`. Milestone 4's pages consume these and nothing else.
- **Task 8 produces** `upsertSource(db, entry, parsed, fetchOutcome): Promise<UpsertResult>` where
  `UpsertResult = { changed: boolean; appCount: number }`, and `recomputeCatalog(db, bundleIds)`.
- **Task 10 produces** `fetchFeed(url: string, options: FetchFeedOptions): Promise<FetchOutcome>` where `FetchOutcome`
  is a discriminated union on `status`: `'ok'` with `bytes`, `httpStatus`, `etag`, `lastModified`, `contentHash`,
  `durationMs`; `'unchanged'` with `httpStatus` 304; `'error'` with `reason` and `message`. Task 11 is its only caller.
- **Task 11 produces** `indexAll(deps: IndexDeps): Promise<IndexReport>` where
  `IndexReport = { attempted: number; ok: number; unchanged: number; failed: number; durationMs: number }`. Tasks 12 and
  13 are its two callers — the CLI and the cron route.

---

### Task 1: catalog, package wiring, the spec edit and ADR 0029

**Files:**

- Modify: `pnpm-workspace.yaml` (catalog additions)
- Modify: `packages/registry/package.json`, `packages/db/package.json`, `packages/indexer/package.json`
- Modify: `docs/specs/2026-09-02-altshelf-design.md` (§0 decision row, §5.1 origins enum)
- Create: `docs/adr/0029-origins-record-every-directory.md`
- Test: `apps/web/__tests__/conventions/adr.test.ts` (already asserts the count; it will fail until the row is added)

**Interfaces:**

- Consumes: nothing.
- Produces: the four catalog entries and the extended `Origin` union that Task 2 encodes.

- [ ] **Step 1: watch the ADR count test fail**

Add the ADR file first, with the template frontmatter and the three headings, and run:

`cd apps/web && pnpm vitest run __tests__/conventions/adr.test.ts`

Expected: FAIL on `has one record per decision in spec section 0` — 29 records against 28 decision rows. That failure is
the point: an ADR without a decision row in the spec is an orphan, and the test says so.

- [ ] **Step 2: add the decision row to spec §0 and the eight values to §5.1**

The row, in the table's existing shape, dated 2026-09-03. The §5.1 `origins` cell gains `ipasearch`, `zeejb`, `luh-99`,
`altsource-viewer`, `onejailbreak`, `altstore-io`, `idevicecentral`, `sidestore-docs` alongside the ten it already
lists. Note the spelling `altstore-io`: the table writes `altstore.io`, but a dot in an enum value is a needless
escaping problem in three languages.

- [ ] **Step 3: run the test to verify it passes**

`cd apps/web && pnpm vitest run __tests__/conventions/adr.test.ts` — expected PASS, 29 records against 29 rows.

- [ ] **Step 4: add the four dependencies to the catalog**

```yaml
'@electric-sql/pglite': 0.5.8
'@neondatabase/serverless': 1.1.0
drizzle-kit: 0.31.10
drizzle-orm: 0.45.2
```

Keep the catalog's existing alphabetical order. Do **not** add `minimumReleaseAgeExclude` entries: all four are months
old and the cooldown does not apply.

- [ ] **Step 5: leave the exports maps and the dependency declarations to the tasks that earn them**

Corrected during execution. This step originally replaced all three wildcard `exports` maps here, which cannot work: an
explicit map lists modules, `src/` is empty in all three packages, and knip fails a declared dependency with no
consumer. `published-packages.test.ts` only forbids a `*` in an exports key for the two _published_ packages, so the
private three keep `"./*": "./src/*.ts"` until they have something to list.

Each package therefore converts its own map, and declares its own dependencies, in the task that writes its first
module: `registry` in Task 2 (`zod`, `@altshelf/core`), `db` in Task 5 (`drizzle-orm`, `@neondatabase/serverless`, with
`drizzle-kit` and `@electric-sql/pglite` as devDependencies), `indexer` in Task 10 (`@altshelf/core`, `@altshelf/db`,
`@altshelf/registry`).

- [ ] **Step 6: verify the gate and commit**

`pnpm install && pnpm check && pnpm exec knip` — all clean. knip is the one that catches a dependency declared with no
consumer, so expect it to fail until each package actually imports what it declares; if it does, move the declaration
into the task that adds the import rather than adding a placeholder import to satisfy it.

```bash
git add -A
git commit -m "chore(registry): extend the origins enum to every directory the research found"
```

---

### Task 2: the registry schema, its types and the loader

**Files:**

- Create: `packages/registry/src/schema.ts`, `packages/registry/src/load.ts`, `packages/registry/src/declined.ts`,
  `packages/registry/schema/source.schema.json`
- Test: `packages/registry/__tests__/schema.test.ts`, `packages/registry/__tests__/load.test.ts`

**Interfaces:**

- Consumes: Task 1's `Origin` union.
- Produces: `registryEntrySchema`, `RegistryEntry`, `loadRegistry`, `loadDeclined`, `isDeclined`.

- [ ] **Step 1: write the failing schema test**

```ts
import { describe, expect, it } from 'vitest'
import { registryEntrySchema } from '@altshelf/registry/schema'

describe('registryEntrySchema', () => {
  it('refuses a slug that is not lowercase letters, digits and hyphens', () => {
    const result = registryEntrySchema.safeParse({ ...valid, slug: 'UTM_Official' })
    expect(result.success).toBe(false)
  })

  it('refuses a URL that is not HTTPS, because the URLs come from strangers', () => {
    const result = registryEntrySchema.safeParse({ ...valid, url: 'http://alt.getutm.app' })
    expect(result.success).toBe(false)
  })

  it('refuses a trust value the reviewer did not choose from', () => {
    const result = registryEntrySchema.safeParse({ ...valid, trust: 'trusted' })
    expect(result.success).toBe(false)
  })

  it('requires a reason and a date when an entry is blocked', () => {
    const result = registryEntrySchema.safeParse({ ...valid, blocked: true })
    expect(result.success).toBe(false)
  })
})
```

`valid` is a module-level fixture matching the spec §5.1 example. The blocked-requires-a-reason rule is a zod
`superRefine`, not a field rule, because it is a relationship between fields — and it is the rule that stops a source
vanishing from the site with no record of why.

- [ ] **Step 2: run it and watch it fail**

`cd packages/registry && pnpm vitest run` — expected FAIL, module not found.

- [ ] **Step 3: write the schema**

Four unions as `z.enum`, exported by name so the lint and the seed share them: `TRUST_VALUES`, `FLAG_VALUES`,
`ORIGIN_VALUES`, and `ADDED_BY_VALUES` (`seed`, `submission`, `crawler`, plus a maintainer handle). `added` and
`blockedAt` are `z.iso.date()`. Infer `RegistryEntry` from the schema; never declare it separately, or the two drift.

- [ ] **Step 4: run it and watch it pass**

- [ ] **Step 5: write the failing loader test**

```ts
it("reads every file in the folder and sorts by slug so the order is not the filesystem's", async () => {
  const entries = await loadRegistry(fixtureDir)
  expect(entries.map((entry) => entry.slug)).toEqual(['alpha', 'beta', 'gamma'])
})

it('names the file when one of them is invalid, because the message is what a contributor sees', async () => {
  await expect(loadRegistry(badFixtureDir)).rejects.toThrow(/broken\.json/)
})
```

- [ ] **Step 6: implement the loader, run, and commit**

`loadRegistry` reads the directory, parses each file, validates it, and throws an error naming the file on the first
failure. Sorting is by slug: a caller that depends on filesystem order has a bug that only appears on another machine.

```bash
git commit -m "feat(registry): the entry schema, its four value unions and the loader"
```

---

### Task 3: `pnpm registry:lint` and the registry workflow

> **Execution order, corrected.** Task 10's fetcher is built before this task. Spec §5.2 gives the lint a `--fetch`
> mode, and the Global Constraint above says the indexer is the only thing that opens a socket to a source. Both hold
> only if the lint borrows the indexer's fetcher rather than growing its own, so `lintRegistry` takes it as an injected
> seam and the CLI composes the two. `@altshelf/registry` never imports `@altshelf/indexer` — that would be a cycle,
> since the indexer reads the registry.

**Files:**

- Create: `packages/registry/src/lint.ts`, `packages/cli/src/commands/registry.ts`, `.github/workflows/registry.yml`,
  `.changeset/<name>.md`
- Modify: `packages/cli/src/commands.ts` (register the command)
- Test: `packages/registry/__tests__/lint.test.ts`, `packages/cli/__tests__/commands/registry.test.ts`

**Interfaces:**

- Consumes: Task 2's `loadRegistry`, `RegistryEntry`.
- Produces: `lintRegistry(entries: RegistryEntry[], options: LintOptions): Promise<LintReport>` where
  `LintReport = { ok: boolean; problems: LintProblem[]; summary: string }`. The workflow posts `summary`.

- [ ] **Step 1: write the failing uniqueness tests**

```ts
it('reports two entries whose URLs normalise to the same source id', async () => {
  const report = await lintRegistry([entry('a', 'https://example.com/'), entry('b', 'https://example.com')], {})
  expect(report.ok).toBe(false)
  expect(report.summary).toContain('example.com')
})
```

The normalised id, not the raw URL, is the identity — `normalizeSourceId` from `@altshelf/core` strips the trailing
slash, so those two rows are the same source wearing two URLs. This is the check that stops the seed's mirrors becoming
duplicate storefronts.

- [ ] **Step 2: run, fail, implement, run, pass**

Checks, in the order the report lists them: schema (already done by the loader, re-reported here so a contributor sees
one summary), slug shape, HTTPS, slug uniqueness, URL uniqueness, normalised-id uniqueness, and — only with `--fetch` —
that the feed fetches and parses. Without `--fetch` the lint touches no network, which is what lets it run in a
pre-commit hook.

- [ ] **Step 3: wire the CLI command**

`altshelf registry lint [--fetch] [--json]`. The dispatcher's table is flat, so `registry` is one command that reads its
own sub-command from `argv[0]` and rejects anything but `lint` with a `UsageError`.

- [ ] **Step 4: write the workflow**

`.github/workflows/registry.yml`, triggered on `pull_request` touching `packages/registry/registry/**`. It runs
`pnpm registry:lint --fetch` and posts `summary` as a comment, updating its own previous comment rather than adding a
second. Give it `pull-requests: write` and nothing else.

- [ ] **Step 5: add the changeset**

This task changes `@altshelf/cli`, so `pnpm changeset` — a minor bump, described as the new command.

- [ ] **Step 6: verify and commit**

```bash
pnpm check && pnpm turbo run test
git commit -m "feat(registry): pnpm registry:lint, and the workflow that comments its summary"
```

---

### Task 4: the seed — 287 entries from the research table

**Files:**

- Create: `packages/registry/scripts/seed-from-table.ts`, `packages/registry/registry/sources/*.json`,
  `packages/registry/registry/declined.json`
- Test: `packages/registry/__tests__/seed.test.ts`

**Interfaces:**

- Consumes: Task 2's schema, Task 3's lint, `slugify` and `normalizeSourceId` from `@altshelf/core`.
- Produces: the registry itself. Task 11 indexes it.

- [ ] **Step 1: write the failing slug-derivation tests**

```ts
it('uses the name when it slugifies to something', () => {
  expect(slugFor({ name: 'UTM', url: 'https://alt.getutm.app' }, taken)).toBe('utm')
})

it('falls back to the host when the name is empty', () => {
  expect(slugFor({ name: '', url: 'https://repo.owo.network/' }, taken)).toBe('repo-owo-network')
})

it('falls back to the host when the name is stylised Unicode that slugify empties', () => {
  expect(slugFor({ name: '𝘐𝘵𝘵𝘻_𝐀7𝐚𝐚 VIP', url: 'https://ittza7aa.com/repo.json' }, taken)).toBe('ittza7aa-com')
})

it('appends a distinguishing host segment on collision, never a counter', () => {
  const taken = new Set(['cypwn-ipa-library'])
  expect(slugFor({ name: 'CyPwn IPA Library', url: 'https://gablilli.github.io/x.json' }, taken)).toBe(
    'cypwn-ipa-library-gablilli'
  )
})
```

- [ ] **Step 2: run, fail, implement `slugFor`, run, pass**

- [ ] **Step 3: write the mapping tables**

Origin tokens map to enum values: `ipasearch`→`ipasearch`, `awesome`→`awesome-altstore`, `explore`→ `explore-directory`,
`alt-pal-trusted`→`altstore-pal-trusted`, `alt-pal-collections`→`altstore-pal-collections`,
`alt-classic-trusted`→`altstore-classic-trusted`, `sidestore-default`→`sidestore-default`, `altstore.io`→ `altstore-io`,
and the five remaining tokens to their own values. Every row also gets `seed`, because that is how it entered this
repository.

Flags come from the seventh column by keyword, and the rule is to over-flag rather than under-flag, which
`docs/patterns/registry.md` names as the failure that matters: `PIRACY`, `cracked`, `Hacked`, `tweaks`, `tweaked`, `++`
→ `tweaked`; `NSFW`, `ADULT`, `JavDB` → `nsfw`; `jailbreak`, `TrollStore` → `jailbreak`. A row whose column is empty
gets no flags.

Trust is `unverified` for every seeded row **except** the AltStore and SideStore first-party sources, which are
`official`. Nothing in the table is evidence that a source is published by the app's own developer, and §5.1 says trust
is the reviewer's, so the seed does not invent it. This is the conservative reading and it is deliberate: raising trust
later is a one-line pull request, lowering it after the site has shown a badge is not.

- [ ] **Step 4: write the failing whole-seed test**

```ts
it('produces one entry per row of the research table', async () => {
  const entries = await loadRegistry()
  expect(entries).toHaveLength(287)
})

it('passes its own lint without fetching', async () => {
  const report = await lintRegistry(await loadRegistry(), {})
  expect(report.problems).toEqual([])
})

it('gives every entry a slug that is stable under a re-run of the generator', async () => {
  expect(await regenerateToTemp()).toEqual(await loadRegistry())
})
```

The third is the one that matters. Slugs are permanent public URLs; a generator whose output depends on iteration order
would quietly renumber them on the next run.

- [ ] **Step 5: run the generator, run the tests, commit**

```bash
pnpm --filter @altshelf/registry exec tsx scripts/seed-from-table.ts
pnpm --filter @altshelf/registry test
git add packages/registry
git commit -m "feat(registry): seed all 287 sources from the source-landscape research table"
```

Commit the generator too. It is the record of how the 287 files were derived, and Task 4's third test re-runs it.

---

### Task 5: the Drizzle schema

**Files:**

- Create: `packages/db/src/schema/sources.ts`, `apps.ts`, `versions.ts`, `news.ts`, `catalog.ts`, `fetch-log.ts`,
  `image-health.ts`, `packages/db/src/schema/enums.ts`
- Test: `packages/db/__tests__/schema/shape.test.ts`

**Interfaces:**

- Consumes: nothing at runtime; mirrors `@altshelf/core`'s canonical types by hand, because the database shape and the
  parse shape are allowed to diverge and pretending otherwise couples a migration to a parser change.
- Produces: the seven table exports and their row types.

- [ ] **Step 1: write the failing shape test**

```ts
it('keys apps by source and bundle id, because a bundle id is only unique within a source', () => {
  expect(primaryKeyColumns(appsTable)).toEqual(['source_id', 'bundle_id'])
})

it('keys versions by source, bundle, version and build, because a feed reuses a version string', () => {
  expect(primaryKeyColumns(versionsTable)).toEqual(['source_id', 'bundle_id', 'version', 'build'])
})
```

Both facts come from the corpus, not from taste: milestone 2 recorded 545 duplicate bundle ids inside a single feed and
feeds that reuse a version string across builds.

- [ ] **Step 2: run, fail, write the tables, run, pass**

One file per table, each its own export, per spec §6. The columns are the spec's table verbatim — do not abbreviate and
do not add. `search` on `apps` and `catalog` is a generated `tsvector` column, not a trigger.

- [ ] **Step 3: commit**

```bash
git commit -m "feat(db): the seven tables of spec section 6, one file each"
```

---

### Task 6: migrations and the PGlite test harness

**Files:**

- Create: `packages/db/drizzle.config.ts`, `packages/db/migrations/0000_*.sql`, `packages/db/src/test.ts`,
  `packages/db/src/client.ts`
- Test: `packages/db/__tests__/migrations.test.ts`

**Interfaces:**

- Consumes: Task 5's tables.
- Produces: `withTestDb`, `type Database`, `createDb`.

- [ ] **Step 1: write the failing migration test**

```ts
it('applies every migration to an empty database', async () => {
  await withTestDb(async (db) => {
    const tables = await db.execute(sql`select tablename from pg_tables where schemaname = 'public'`)
    expect(tables.rows.map((row) => row.tablename).toSorted()).toEqual([
      '__drizzle_migrations',
      'apps',
      'catalog',
      'fetch_log',
      'image_health',
      'news',
      'sources',
      'versions'
    ])
  })
})

it('creates the GIN indexes the search path depends on', async () => {
  await withTestDb(async (db) => {
    const indexes = await db.execute(sql`select indexname from pg_indexes where tablename = 'catalog'`)
    expect(indexes.rows.map((row) => row.indexname)).toContain('catalog_search_idx')
  })
})
```

- [ ] **Step 2: run, fail, generate the migration, run, pass**

`pnpm --filter @altshelf/db exec drizzle-kit generate`. Check the generated SQL in: PGlite must load `pg_trgm`, so the
migration carries `create extension if not exists pg_trgm`. If PGlite cannot provide an extension the migration needs,
that is a finding to record against milestone 3 now, not a reason to hand-write a second schema for tests.

- [ ] **Step 3: implement `withTestDb`**

A fresh in-memory PGlite per call, migrations applied from the real `migrations/` folder, and the instance closed in a
`finally`. Do not share one database across tests with truncation between them: a test that leaks state passes alone and
fails in a suite, which is the worst failure to debug.

- [ ] **Step 4: implement `createDb`**

Two drivers behind one signature, chosen by an explicit argument and never by sniffing the environment: the
`@neondatabase/serverless` HTTP driver for request-time reads, the pooled driver for the indexer. Sniffing is how a page
ends up holding a pool open in a serverless function.

- [ ] **Step 5: commit**

```bash
git commit -m "feat(db): the initial migration, the two drivers and the PGlite test harness"
```

---

### Task 7: the repository read seam

**Files:**

- Create: `packages/db/src/repository/sources.ts`, `apps.ts`, `catalog.ts`
- Test: `packages/db/__tests__/repository/sources.test.ts`, `catalog.test.ts`

**Interfaces:**

- Consumes: Tasks 5 and 6.
- Produces: `sources.bySlug`, `sources.all`, `sources.due`, `apps.forSource`, `catalog.byBundleId`, `catalog.search`.
  Milestone 4's pages consume these and nothing else.

- [ ] **Step 1: write the failing tests**

```ts
it('returns nothing for a blocked source, so a blocked entry cannot be reached by URL', async () => {
  await withTestDb(async (db) => {
    await seedSource(db, { slug: 'blocked-one', blocked: true })
    expect(await sources.bySlug(db, 'blocked-one')).toBeUndefined()
  })
})

it('orders due sources by next_fetch_at so the most overdue is fetched first', async () => {
  /* … */
})
```

The blocked rule belongs here rather than in a page, because every caller needs it and one that forgets is a disclosure
bug.

- [ ] **Step 2: run, fail, implement, run, pass, commit**

```bash
git commit -m "feat(db): the repository seam pages read through"
```

---

### Task 8: the write path and the canonical listing rule

**Files:**

- Create: `packages/db/src/write/upsert-source.ts`, `packages/db/src/write/recompute-catalog.ts`
- Test: `packages/db/__tests__/write/upsert-source.test.ts`, `recompute-catalog.test.ts`

**Interfaces:**

- Consumes: Tasks 5–7, `ParseResult` from `@altshelf/core`.
- Produces: `upsertSource`, `recomputeCatalog`.

- [ ] **Step 1: write the failing idempotence tests**

```ts
it('writes nothing on a second run with an unchanged content hash', async () => {
  await withTestDb(async (db) => {
    const first = await upsertSource(db, entry, parsed, outcome)
    const second = await upsertSource(db, entry, parsed, outcome)
    expect(first.changed).toBe(true)
    expect(second.changed).toBe(false)
    expect(await lastChangedAt(db, entry.slug)).toEqual(first.at)
  })
})

it('removes an app the feed no longer carries', async () => {
  /* … */
})
```

The second is the one that gets forgotten: an upsert that only inserts and updates leaves an app on the site after the
source has removed it.

- [ ] **Step 2: write the failing canonical-listing tests**

```ts
it('prefers the higher trust rank for a bundle id carried by two sources', async () => {
  /* … */
})
it('breaks a trust tie on the newer latest version date, then on app count', async () => {
  /* … */
})
```

Spec §6's rule, in order: trust rank, then newest latest version date, then more apps.

- [ ] **Step 3: run, fail, implement, run, pass, commit**

```bash
git commit -m "feat(db): idempotent source upserts and the canonical listing rule"
```

---

### Task 9: the conventions test that keeps fetching in one place

**Files:**

- Create: `apps/web/__tests__/conventions/one-fetcher.test.ts`

- [ ] **Step 1: write the test, and prove it fails by planting a violation**

It walks every workspace's `src/`, and fails if anything outside `packages/indexer/src/fetcher.ts` mentions `node:dns`,
or calls `fetch(` on a value that is not `io.fetch`. Prove the guard works by temporarily adding a `fetch(` call to
another package, watching it fail, then removing it. A guard that has never failed is a guard nobody has tested.

- [ ] **Step 2: commit**

```bash
git commit -m "test(web): fail the build if anything but the indexer opens a socket to a source"
```

---

### Task 10: the fetcher and its refusals

**Files:**

- Create: `packages/indexer/src/guard.ts`, `packages/indexer/src/fetcher.ts`, `packages/indexer/test/msw.ts`
- Test: `packages/indexer/__tests__/guard.test.ts`, `packages/indexer/__tests__/fetcher.test.ts`

**Interfaces:**

- Consumes: nothing above it.
- Produces: `assertPublicAddress`, `fetchFeed`, `FetchOutcome`.

- [ ] **Step 1: write the failing refusal tests, one per rule of spec §12**

```ts
it.each([
  ['loopback', '127.0.0.1'],
  ['private class A', '10.0.0.1'],
  ['private class B', '172.16.0.1'],
  ['private class C', '192.168.1.1'],
  ['link-local', '169.254.0.1'],
  ['cloud metadata', '169.254.169.254'],
  ['IPv6 loopback', '::1'],
  ['IPv6 unique local', 'fd00::1']
])('refuses %s', (_label, address) => {
  expect(() => assertPublicAddress(address)).toThrow(/refused/)
})
```

Every one of these is a real SSRF target and the URLs come from strangers. The IPv6 rows are the ones usually forgotten.

- [ ] **Step 2: run, fail, implement the guard, run, pass**

- [ ] **Step 3: write the failing fetcher tests**

Each rule of §12 gets a test through MSW: a non-HTTPS URL is refused before a socket opens; a redirect chain of six is
refused at five; each redirect hop is re-resolved and re-checked, because a public hostname redirecting to
`169.254.169.254` is the actual attack; a body over 16 MB is abandoned mid-stream rather than buffered and then
measured; a slow response times out at 15 s; the User-Agent is exactly `AltShelf/<version> (+https://altshelf.app)`; a
304 returns `status: 'unchanged'` without a body.

The size cap test matters most: an implementation that reads the whole body and then checks `length` has already spent
the memory the cap exists to protect.

- [ ] **Step 4: run, fail, implement, run, pass, commit**

```bash
git commit -m "feat(indexer): the fetcher, and a test for every refusal spec section 12 requires"
```

---

### Task 11: the indexing run

**Files:**

- Create: `packages/indexer/src/schedule.ts`, `packages/indexer/src/run.ts`, `packages/indexer/src/health.ts`
- Test: `packages/indexer/__tests__/schedule.test.ts`, `run.test.ts`, `health.test.ts`

**Interfaces:**

- Consumes: Tasks 2, 8, 10.
- Produces: `indexAll`, `nextFetchAt`, `healthReport`.

- [ ] **Step 1: write the failing backoff tests**

```ts
it('backs off exponentially with a ceiling, so a dead source is not retried at full rate', () => {
  expect(minutesBetween(now, nextFetchAt(now, 0))).toBe(360)
  expect(minutesBetween(now, nextFetchAt(now, 1))).toBe(720)
  expect(minutesBetween(now, nextFetchAt(now, 5))).toBeLessThanOrEqual(10080)
})
```

- [ ] **Step 2: write the failing run tests**

```ts
it('upserts every registry entry before fetching, so a merged pull request is a row on the next run', async () => {
  /* … */
})
it('sends the stored etag and treats a 304 as a success that changed nothing', async () => {
  /* … */
})
it('invalidates only the tags of the sources that changed', async () => {
  /* … */
})
it('records a failure and keeps going, because one dead source must not end the run', async () => {
  /* … */
})
```

The last is the one that decides whether the cron is useful: 25 % of feeds are offline at any moment (spec §2), so a run
that aborts on the first failure never finishes.

- [ ] **Step 3: run, fail, implement, run, pass**

`indexAll` takes its dependencies as an argument — the database, the registry, the fetcher, the clock, the tag
invalidator — so the tests substitute all five. Cache tags are `source:<sourceId>`, per `docs/patterns/data.md`.

- [ ] **Step 4: implement `healthReport` against spec §11.3**

Sources whose `consecutive_failures` span seven days, with the last error, the last successful fetch and a suggested
action. Recovery drops the row.

- [ ] **Step 5: commit**

```bash
git commit -m "feat(indexer): the run behind the cron, its backoff and the health report"
```

---

### Task 12: `altshelf index` and `altshelf health`

**Files:**

- Create: `packages/cli/src/commands/index-command.ts`, `packages/cli/src/commands/health.ts`, `.changeset/<name>.md`
- Modify: `packages/cli/src/commands.ts`
- Test: `packages/cli/__tests__/commands/index-command.test.ts`

**Interfaces:**

- Consumes: Task 11's `indexAll` and `healthReport`.
- Produces: two dispatcher entries.

- [ ] **Step 1: write the failing tests, implement, pass**

Both commands take the database URL from `io.env`, never from `process.env`, so the `Io` seam still holds and the tests
never reach a socket. `altshelf index [--only <slug>] [--force]`; `--force` ignores `next_fetch_at` but not the content
hash.

- [ ] **Step 2: add the changeset and commit**

```bash
git commit -m "feat(cli): altshelf index and altshelf health"
```

---

### Task 13: the cron route

**Files:**

- Create: `apps/web/app/api/cron/index/route.ts`
- Modify: `apps/web/vercel.json` (the cron entry)
- Test: `apps/web/__tests__/app/cron-index.test.ts`

- [ ] **Step 1: write the failing authorisation tests**

```ts
it('refuses a request with no bearer secret', async () => {
  expect((await GET(new Request('https://altshelf.app/api/cron/index'))).status).toBe(401)
})

it('refuses a wrong secret in constant time', async () => {
  /* … */
})
it('runs the index when the secret matches', async () => {
  /* … */
})
```

- [ ] **Step 2: run, fail, implement, run, pass**

Compare with `timingSafeEqual`, not `===`. The route is `export const dynamic = 'force-dynamic'` and `maxDuration` set
to the cron budget, and it is linked from nowhere.

- [ ] **Step 3: add the cron schedule**

```json
{ "crons": [{ "path": "/api/cron/index", "schedule": "0 */6 * * *" }] }
```

Six-hourly matches the 360-minute base interval of Task 11's backoff. If the two disagree, the backoff is the one that
is right and the schedule follows it.

- [ ] **Step 4: commit**

```bash
git commit -m "feat(web): the cron route behind its bearer secret"
```

---

### Task 14: run it against production and close the milestone

- [ ] **Step 1: apply the migrations to the Neon database**

Through the Vercel build step, not from a laptop. The `DATABASE_URL` already exists on all three environments from
milestone 1b.

- [ ] **Step 2: run one full index against production and record the numbers**

Attempted, ok, unchanged, failed, and the wall-clock duration. The acceptance criterion is that a full index completes
inside the cron budget; if it does not, the finding is a real one and belongs in the milestone record rather than being
smoothed over by raising the budget.

- [ ] **Step 3: verify the three acceptance criteria**

- The production database holds all 287 seeded sources.
- A full index completes within the cron budget.
- The registry workflow comments on a test pull request — open one that edits a registry file and confirm the comment.

- [ ] **Step 4: record anything deferred**

Against a milestone, in this document's final section. Nothing is deferred silently (ADR 0025).

---

## What the production run actually measured

Recorded on 2026-09-03, running from a laptop against Neon in `us-east-1`. A run inside the deployment is co-located
with the database and should be faster, so treat these as an upper bound.

| Run                   | Result                                                     |
| --------------------- | ---------------------------------------------------------- |
| Cold, all 285         | attempted 285, ok 133, unchanged 50, failed 102, **557 s** |
| Steady state, all 285 | attempted 285, ok 0, unchanged 190, failed 95, **74 s**    |

Stored: 4,012 apps, 6,577 versions, 1,166 catalog entries, 592 news items.

Fetch outcomes across both runs: 178 ok, 95 unchanged, 65 unparseable, 38 dns, 37 http-error, 7 network, 6 timeout, 3
refused-address, 3 not-https. The last two are the §12 guard doing its job on real data — three registry URLs resolve to
private addresses and three redirect off HTTPS.

Four things the production data found that no test had:

1. **A feed with two news items sharing one identifier**, which violates the composite primary key. The corpus had
   already counted 545 duplicate bundle ids inside a single source, so the same was waiting for apps. The feed is now
   de-duplicated on the way in, first occurrence winning, which is what the clients do.
2. **One bad source aborted the whole run**, discarding 284 sources' work. An unexpected error is now that source's
   failure and the run continues.
3. **`syncRegistry` cost more than the fetching.** 285 individual upserts to another region took over a minute before a
   single source was fetched; it is one statement per 250 rows now.
4. **A sequential run cannot fit the cron budget.** Fetching is now bounded-concurrent, and the cron route takes only
   the due sources, 150 at a time, rather than the whole registry.

## Milestone acceptance

From spec §16, verbatim:

1. Production database holds all seeded sources.
2. A full index completes within the cron budget.
3. The registry workflow comments on a test pull request.

Plus the standing gates: `pnpm check`, `pnpm turbo run test`, `pnpm turbo run build` and `pnpm exec knip` all clean, and
CI, E2E and Lighthouse green.

## Deferred out of this milestone

- **The crawler** (`altshelf discover`, spec §11.1) and **blocked-list sync** (§11.2) are milestone 6. The `origins`
  values this milestone adds are what will let the crawler tell a source it has already seen from a new one.
- **The health issue's GitHub side** (`health.yml` opening and updating the issue) is milestone 6 with the rest of the
  GitHub App work. `healthReport` returns the rows in this milestone; nothing posts them yet.
- **Image health** (`image_health`) gets its table here because a later migration to add one is more disruptive than a
  column nobody writes yet. The checker itself is milestone 7, with the sharp-based normalisation already deferred there
  in milestone 2.
- **Search** is a milestone 5 surface. This milestone creates `catalog.search`, its GIN index and the trigram indexes,
  and `catalog.search()` in the repository, because they are schema. The search page is not here.
