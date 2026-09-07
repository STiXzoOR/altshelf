# AltShelf Milestone 4d — the catalogue ships with the deployment

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task,
> directly in the session. Steps use checkbox (`- [ ]`) syntax for tracking. `pnpm plan:status` rewrites
> `docs/plans/PROGRESS.md` from those checkboxes; run it after every task.

**Status:** in progress

**Goal:** no page reads a database. The catalogue becomes a SQLite file the indexer writes and the deployment carries,
so every page renders whole from a local read, nothing waits behind a skeleton, a rendered page is cached until the next
deployment, and Neon leaves the project entirely.

**Architecture:** ADR 0044. `packages/db` stops being a Postgres package and becomes a snapshot package: the same
tables, the same repository interface, the same seam the web app already reads through — on SQLite through Drizzle's
`sqlite-proxy` driver over Node's built-in `node:sqlite`, so no native module ships. Arrays and `jsonb` become JSON text
read with `json_each`; the generated `tsvector` and its GIN index become an FTS5 table; the `pg_trgm` similarity that
gave typo tolerance becomes a scan over three thousand names. The indexer keeps its fetcher, its parser and its rules
untouched and writes to the snapshot instead of Postgres; it runs on a GitHub Actions schedule, publishes the snapshot
as a release asset and asks Vercel for a deployment. The web application opens the file read-only at module scope, drops
every `use cache` and `loading.tsx` that existed to hide a database round trip, and prerenders per store through a
middleware rewrite.

**Tech Stack:** what is here, less Neon and `pg`: Next 16 with Cache Components, React 19, Drizzle on `sqlite-core`,
`node:sqlite` (Node 24 standard library), vitest with in-memory SQLite in place of PGlite, Playwright, GitHub Actions.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md` — §7.2 rewritten, §2's data row, §6's search rule, §3.6's workflow
table, §0's decision table. ADR 0044 is the record.

**Measured before deciding, on the production copy (2026-09-07):** 285 sources, 6,304 apps, 3,307 catalogue rows, 8,916
versions and 599 news items convert to a 13.1 MB SQLite file, 2.9 MB gzipped, built in 207 ms. Reads: home shelves 0.4
ms, category counts 0.1 ms, the directory's ranked page 0.4 ms, the largest source's 1,440 listings 2.6 ms, an app's
carriers 0.15 ms, its versions 0.4 ms, news 0.2 ms, FTS5 search 0.03 ms. Apple's own navigation, for the target: one 20
KB request, heading painted in 137 ms.

## Phases

| Phase | Delivers                                                                                      | Branch                    |
| ----- | --------------------------------------------------------------------------------------------- | ------------------------- |
| A     | The record: ADR 0044, the spec amendments, this plan                                          | `feat/m5-static-snapshot` |
| B     | The snapshot: the SQLite schema, the reader, the test harness                                 | same                      |
| C     | The repository on SQLite, module by module, with its tests                                    | same                      |
| D     | The indexer writes the snapshot; Postgres, Neon and the migrations are deleted                | same                      |
| E     | The web application reads the snapshot; every data boundary and skeleton goes                 | same                      |
| F     | The store as a middleware rewrite, so each store is its own prerendered page                  | same                      |
| G     | Delivery: the Actions schedule, the published snapshot, the deploy hook, the Vercel cron gone | same                      |
| H     | The gate, and navigation measured against Apple's 137 ms                                      | same                      |

---

# Phase A — the record

### Task 1: ADR 0044, the spec amendments and this plan

**Files.** Create `docs/adr/0044-the-catalogue-ships-with-the-deployment.md` and this plan; modify
`docs/specs/2026-09-02-altshelf-design.md` (§0's decision table, §2's data row, §6's search rule, §7.2 rewritten, §3.6's
workflow table).

- [x] The record written, with the measurements that decided it.
- [x] Commit: `docs: the catalogue ships with the deployment — ADR 0044 and the spec it amends`.

---

# Phase B — the snapshot

### Task 2: the SQLite schema

**Files.** Create `packages/db/src/schema/sqlite/{sources,apps,catalog,news,versions,submissions}.ts` mirroring the
Postgres tables on `drizzle-orm/sqlite-core`: `text`, `integer`, `integer({ mode: 'boolean' })`, dates as ISO text,
arrays and `jsonb` as `text({ mode: 'json' })`. Create `packages/db/src/schema/sqlite/fts.ts` declaring the FTS5 virtual
table and the statements that build it. Modify `packages/db/package.json` (`exports`, drop `pg`,
`@neondatabase/serverless`, `@electric-sql/pglite`). Tests: `packages/db/__tests__/schema/sqlite.test.ts` — every
Postgres table has a SQLite counterpart with the same columns, JSON columns round-trip an array and an object, a boolean
round-trips.

- [ ] Failing tests as above; then the schema; then green.
- [ ] Commit: `feat(db): the catalogue's tables as SQLite, arrays and documents as JSON text`.

### Task 3: the snapshot file — open, create, read

**Files.** Create `packages/db/src/snapshot/open.ts` (`openSnapshot(path, { readOnly })` returning a Drizzle database
over `node:sqlite` through `sqlite-proxy`, `mmap_size` set, `foreign_keys` on), `packages/db/src/snapshot/create.ts`
(`createSnapshot(path)`: the schema, the indexes, the FTS5 table and its triggers), and
`packages/db/src/snapshot/publish.ts` (`vacuumInto(db, path)` so a live snapshot is copied without stopping writes).
Modify `packages/db/src/test.ts`: `withTestDb` opens `:memory:` and creates the schema, replacing PGlite. Tests:
`packages/db/__tests__/snapshot/open.test.ts` — a created snapshot has every table and index, a read-only handle refuses
a write, `vacuumInto` produces a file that opens and answers, and a second `openSnapshot` on the same path shares the
page cache rather than re-reading.

- [ ] Failing tests as above; then the module; then green, and the whole database suite green on the new harness.
- [ ] Commit: `feat(db): a snapshot is opened read-only and created from the schema`.

---

# Phase C — the repository on SQLite

### Task 4: `catalog` — the shelves, the categories, the store scope

**Files.** Modify `packages/db/src/repository/catalog.ts` and `packages/db/src/repository/scope.ts`: `kinds && array[…]`
becomes `exists (select 1 from json_each(kinds) where value in (…))`; `latest_date desc nulls last` becomes
`latest_date is null, latest_date desc`. Tests: the existing `catalog.test.ts` cases, unchanged in meaning, on the new
harness.

- [ ] The existing tests pass against SQLite, the store scope included.
- [ ] Commit: `feat(db): the catalogue's shelves and its store scope on SQLite`.

### Task 5: `catalog.searchPage` — FTS5 with the name first, and typos

**Files.** Modify `packages/db/src/repository/catalog.ts`: `websearch_to_tsquery`/`ts_rank_cd` become an FTS5 `match`
with `bm25`, keeping 2026-09-07's ranking — an exact name, then a name that begins with the words, then the rank, then
trust. Create `packages/db/src/repository/similar.ts`: the typo pass, a trigram overlap over the catalogue's names, used
only when the match returns nothing. Tests: every existing search case, plus the ranking case from 2026-09-07 and a typo
case that names the app.

- [ ] Failing tests as above; then the query; then green.
- [ ] Commit: `feat(db): search is FTS5, ranked by the name, with a typo pass that needs no extension`.

### Task 6: `sources`, `news`, `apps`, `versions`

**Files.** Modify the remaining repository modules for SQLite: the correlated count in `sources.scopedCount`, the
`exists` subquery in `news.recent`, `apps.forSource`, `versions`. Tests: the existing cases on the new harness.

- [ ] The existing tests pass against SQLite.
- [ ] Commit: `feat(db): the directory, the news and a source's apps on SQLite`.

---

# Phase D — the indexer writes the snapshot

### Task 7: the writes

**Files.** Modify `packages/db/src/write/{upsert-source,recompute-catalog,sync-registry}.ts`: `onConflictDoUpdate` with
`excluded` is SQLite's too, so the shape survives; arrays become JSON. Tests: the existing write tests on the new
harness, the 2026-09-07 kinds case included.

- [ ] The existing tests pass against SQLite.
- [ ] Commit: `feat(db): the indexer's writes on SQLite`.

### Task 8: the run, against a snapshot

**Files.** Modify `packages/indexer/src/run.ts` and its deps to take an opened snapshot rather than a Postgres handle;
create `packages/indexer/src/snapshot-run.ts`, the entry the workflow calls: open the previous snapshot, run, write the
next one with `vacuumInto`. Modify `packages/db/scripts/seed-e2e.ts` to seed a snapshot file. Delete
`packages/db/scripts/migrate.ts`, `packages/db/drizzle.config.ts` and `packages/db/migrations/`. Tests:
`packages/indexer/__tests__/snapshot-run.test.ts` — a run over MSW-served feeds produces a file whose catalogue answers,
and a second run over a 304 leaves the previous copy in place.

- [ ] Failing tests as above; then the entry; then green.
- [ ] Commit: `feat(indexer): a run reads the published snapshot and writes the next one`.

---

# Phase E — the web application reads the snapshot

### Task 9: the read path

**Files.** Modify `apps/web/data/db/*.ts`: open the snapshot once at module scope, drop every `'use cache'`, `cacheTag`
and `cacheLife` around a catalogue read. Create `apps/web/lib/snapshot.ts` (the path, resolved for the function bundle,
and the single handle). Modify `apps/web/next.config.ts` (`outputFileTracingIncludes` for the file). Delete
`apps/web/app/api/cron/index/route.ts` and its test. Tests: the existing page tests, plus
`apps/web/__tests__/conventions/no-request-database.test.ts` — no module under `app/` or `data/` imports a Postgres
driver, and no catalogue read is wrapped in `'use cache'`.

- [ ] Failing tests as above; then the read path; then green.
- [ ] Commit: `feat(web): every page reads the snapshot the deployment carries`.

### Task 10: the boundaries and the skeletons

**Files.** Delete the `loading.tsx` files that exist for data and the `<Suspense>` wrappers around catalogue reads in
the hub and storefront pages; keep the skeleton components only where a genuinely slow thing remains. Modify the page
tests that assert a boundary. Tests: `apps/web/__tests__/conventions/no-data-skeletons.test.ts` — no route has a
`loading.tsx` whose fallback is a catalogue skeleton; a page test renders each page with content present in one pass.

- [ ] Failing tests as above; then the deletions; then green.
- [ ] Commit: `feat(web): a page renders whole, because nothing it reads is slow`.

---

# Phase F — the store as a rewrite

### Task 11: middleware, and a page per store

**Files.** Modify `apps/web/proxy.ts` (or create `apps/web/middleware.ts` beside it) to read `altshelf-store` and
rewrite onto an internal segment; modify the route group so the store is a route parameter with `generateStaticParams`
over the four values; modify `apps/web/data/store.ts` to read the parameter rather than the cookie at render time.
Tests: the store page tests, plus a middleware test — a request with no cookie renders `all`, a request with `pal`
renders PAL's page, and the address the reader sees never carries the store.

- [ ] Failing tests as above; then the rewrite; then green.
- [ ] Commit: `feat(web): each store is its own prerendered page, chosen by a rewrite`.

---

# Phase G — delivery

### Task 12: the workflow, the published snapshot, the deploy

**Files.** Create `.github/workflows/index.yml`: every six hours and on demand, download the published snapshot, run the
indexer, publish the new one to the `snapshot` release, call the Vercel deploy hook. Modify `apps/web/vercel.json` (the
build downloads the snapshot; the cron is gone; the migrate step is gone). Create `packages/db/scripts/pull.ts` and
`build.ts` behind `pnpm snapshot:pull` and `pnpm snapshot:build`. Modify `CONTRIBUTING.md` and `apps/web/AGENTS.md`.
Tests: `apps/web/__tests__/conventions/workflows.test.ts` — `index.yml` is in the spec's table, has the schedule and the
permissions it needs, and `vercel.json` has no cron and no migrate.

- [ ] Failing tests as above; then the workflow; then green.
- [ ] Commit: `ci: the indexer runs in Actions, publishes the snapshot and asks for a deployment`.

### Task 13: Neon and Postgres leave

**Files.** Delete the Postgres schema, the migrations, the PGlite harness and the drivers from
`packages/db/package.json` and the catalog in `pnpm-workspace.yaml`; remove `DATABASE_URL` and the `PG*` variables from
the env schema, the workflows and the documentation; update `README.md`, `CONTRIBUTING.md`, `CONTEXT.md` and the
`AGENTS.md` files that name Postgres. Tests: the env schema's test, and a convention test that no manifest depends on
`pg`, `@neondatabase/serverless` or `@electric-sql/pglite`.

- [ ] Failing tests as above; then the deletions; then green.
- [ ] Commit: `chore: Neon and Postgres leave the project`.

---

# Phase H — the gate

### Task 14: the gate, and the navigation measured

- [ ] `pnpm check`, every unit suite, the story suite, the end-to-end suite on a fresh build, `pnpm size-limit`,
      Lighthouse; the snapshot's size and build time recorded; a navigation probe on the built site against Apple's 137
      ms and its one request, with the numbers written here; `pnpm plan:status`; the pull request opened.

## Milestone acceptance

No module the runtime loads imports a database driver. Every page renders whole, with no skeleton for data, from a
snapshot the deployment carries. A navigation fetches one payload and paints the destination without a loading state.
The indexer runs in Actions, publishes the snapshot and triggers the deployment that serves it. `DATABASE_URL` appears
nowhere. `pnpm check`, `pnpm test` and `pnpm e2e` green.

## Deferred out of this milestone

- Splitting the snapshot per route. Thirteen megabytes needs no splitting; a catalogue ten times the size would.
- A search service. FTS5 in the snapshot answers in a tenth of a millisecond at this size.
