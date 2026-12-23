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

- [x] Failing tests as above; then the schema; then green.
- [x] Commit: `feat(db): the catalogue's tables as SQLite, arrays and documents as JSON text`.

**Record, 2026-09-07.** Rewritten in place rather than beside the Postgres schema: every consumer deep-imports
`@altshelf/db/schema/*`, so porting the files keeps each import path and the whole repository, indexer and web app
compile against the new dialect without a rename. Arrays and documents are `text({ mode: 'json' })`, an instant is
`integer({ mode: 'timestamp_ms' })` so it arrives as a `Date` and sorts numerically, a boolean is an integer, and the
enums are unions the columns carry as their `$type`. A test holds the Drizzle tables and the SQL that creates them
together — a column in one and not the other is a query that fails only in production.

### Task 3: the snapshot file — open, create, read

**Files.** Create `packages/db/src/snapshot/open.ts` (`openSnapshot(path, { readOnly })` returning a Drizzle database
over `node:sqlite` through `sqlite-proxy`, `mmap_size` set, `foreign_keys` on), `packages/db/src/snapshot/create.ts`
(`createSnapshot(path)`: the schema, the indexes, the FTS5 table and its triggers), and
`packages/db/src/snapshot/publish.ts` (`vacuumInto(db, path)` so a live snapshot is copied without stopping writes).
Modify `packages/db/src/test.ts`: `withTestDb` opens `:memory:` and creates the schema, replacing PGlite. Tests:
`packages/db/__tests__/snapshot/open.test.ts` — a created snapshot has every table and index, a read-only handle refuses
a write, `vacuumInto` produces a file that opens and answers, and a second `openSnapshot` on the same path shares the
page cache rather than re-reading.

- [x] Failing tests as above; then the module; then green, and the whole database suite green on the new harness.
- [x] Commit: `feat(db): a snapshot is opened read-only and created from the schema`.

---

**Record, 2026-09-07.** `openSnapshot` runs Drizzle's `sqlite-proxy` over `node:sqlite`, so nothing native ships. Two
things the driver taught us, both now in its comments: `undefined` cannot be bound and means SQL NULL, and rows must be
read positionally through `setReturnArrays` — read as objects, a join that selects `apps.name` and `sources.name` keeps
only the last of them, which silently emptied every joined read. The harness is an in-memory snapshot per test rather
than one shared database rolled back, which is simpler and removes the shared state.

# Phase C — the repository on SQLite

### Task 4: `catalog` — the shelves, the categories, the store scope

**Files.** Modify `packages/db/src/repository/catalog.ts` and `packages/db/src/repository/scope.ts`: `kinds && array[…]`
becomes `exists (select 1 from json_each(kinds) where value in (…))`; `latest_date desc nulls last` becomes
`latest_date is null, latest_date desc`. Tests: the existing `catalog.test.ts` cases, unchanged in meaning, on the new
harness.

- [x] The existing tests pass against SQLite, the store scope included.
- [x] Commit: `feat(db): the catalogue's shelves and its store scope on SQLite`.

**Record, 2026-09-07.** `kinds && array[…]` became `exists (select 1 from json_each(kinds) where value in (…))`, and
`desc nulls last` became `is null, desc` — SQLite sorts nulls high in a descending order, which would have filled the
"recent" shelf with undated apps. The existing cases carried the port: 49 of them, unchanged in meaning.

### Task 5: `catalog.searchPage` — FTS5 with the name first, and typos

**Files.** Modify `packages/db/src/repository/catalog.ts`: `websearch_to_tsquery`/`ts_rank_cd` become an FTS5 `match`
with `bm25`, keeping 2026-09-07's ranking — an exact name, then a name that begins with the words, then the rank, then
trust. Create `packages/db/src/repository/similar.ts`: the typo pass, a trigram overlap over the catalogue's names, used
only when the match returns nothing. Tests: every existing search case, plus the ranking case from 2026-09-07 and a typo
case that names the app.

- [x] Failing tests as above; then the query; then green.
- [x] Commit: `feat(db): search is FTS5, ranked by the name, with a typo pass that needs no extension`.

**Record, 2026-09-07.** An FTS5 match over the catalogue's names, subtitles, developers and bundle ids, kept true by the
table's own triggers — the external-content index has no other way to be told, and a stale one is invisible until a
search misses. Every term is quoted, so a reader's punctuation is not syntax. The ranking is 2026-09-07's: an exact
name, then a name that begins with the words, then trust, then the shorter name. The typo pass is TypeScript over the
catalogue's three thousand names, 1.2 ms measured, and runs only when the index found nothing.

### Task 6: `sources`, `news`, `apps`, `versions`

**Files.** Modify the remaining repository modules for SQLite: the correlated count in `sources.scopedCount`, the
`exists` subquery in `news.recent`, `apps.forSource`, `versions`. Tests: the existing cases on the new harness.

- [x] The existing tests pass against SQLite.
- [x] Commit: `feat(db): the directory, the news and a source's apps on SQLite`.

---

**Record, 2026-09-07.** The directory's correlated count, the news feed's installable subquery and a source's apps
carried over unchanged apart from the array overlap. `now()` is `unixepoch() * 1000`, because an instant is milliseconds
here.

# Phase D — the indexer writes the snapshot

### Task 7: the writes

**Files.** Modify `packages/db/src/write/{upsert-source,recompute-catalog,sync-registry}.ts`: `onConflictDoUpdate` with
`excluded` is SQLite's too, so the shape survives; arrays become JSON. Tests: the existing write tests on the new
harness, the 2026-09-07 kinds case included.

- [x] The existing tests pass against SQLite.
- [x] Commit: `feat(db): the indexer's writes on SQLite`.

**Record, 2026-09-07.** `onConflictDoUpdate` with `excluded` is SQLite's too, so the writes needed no reshaping. 136
database tests green.

### Task 8: the run, against a snapshot

**Files.** Modify `packages/indexer/src/run.ts` and its deps to take an opened snapshot rather than a Postgres handle;
create `packages/indexer/src/snapshot-run.ts`, the entry the workflow calls: open the previous snapshot, run, write the
next one with `vacuumInto`. Modify `packages/db/scripts/seed-e2e.ts` to seed a snapshot file. Delete
`packages/db/scripts/migrate.ts`, `packages/db/drizzle.config.ts` and `packages/db/migrations/`. Tests:
`packages/indexer/__tests__/snapshot-run.test.ts` — a run over MSW-served feeds produces a file whose catalogue answers,
and a second run over a 304 leaves the previous copy in place.

- [x] Failing tests as above; then the entry; then green.
- [x] Commit: `feat(indexer): a run reads the published snapshot and writes the next one`.

---

**Record, 2026-09-07.** The entry points open a snapshot instead of a connection; `openForWriting` creates one when
there is none, which is a first run or a fresh clone. A run ends by rebuilding the search index and, when `--publish`
names a path, writing the packed copy with `vacuum into`. The migrations, the drizzle config and the migrate script are
deleted: a snapshot is built whole, never altered in place. Verified against twelve live feeds — 8 ok, 4 failed, 15 s —
producing 147 apps, 134 catalogue rows, 366 versions and 58 news items, with search answering and 131 of the 134
carrying kinds.

# Phase E — the web application reads the snapshot

### Task 9: the read path

**Files.** Modify `apps/web/data/db/*.ts`: open the snapshot once at module scope, drop every `'use cache'`, `cacheTag`
and `cacheLife` around a catalogue read. Create `apps/web/lib/snapshot.ts` (the path, resolved for the function bundle,
and the single handle). Modify `apps/web/next.config.ts` (`outputFileTracingIncludes` for the file). Delete
`apps/web/app/api/cron/index/route.ts` and its test. Tests: the existing page tests, plus
`apps/web/__tests__/conventions/no-request-database.test.ts` — no module under `app/` or `data/` imports a Postgres
driver, and no catalogue read is wrapped in `'use cache'`.

- [x] Failing tests as above; then the read path; then green.
- [x] Commit: `feat(web): every page reads the snapshot the deployment carries`.

**Record, 2026-09-07.** `data/database.ts` opens the file read-only at module scope; the path is `ALTSHELF_SNAPSHOT`,
else `catalogue.db` beside the working directory, which is where the build traces it. Every `use cache`, `cacheTag` and
`cacheLife` is gone from the data layer, the cron route with them, and the convention test that allowed one importer
outside the data layer now allows none.

### Task 10: the boundaries and the skeletons

**Files.** Delete the `loading.tsx` files that exist for data and the `<Suspense>` wrappers around catalogue reads in
the hub and storefront pages; keep the skeleton components only where a genuinely slow thing remains. Modify the page
tests that assert a boundary. Tests: `apps/web/__tests__/conventions/no-data-skeletons.test.ts` — no route has a
`loading.tsx` whose fallback is a catalogue skeleton; a page test renders each page with content present in one pass.

- [x] Failing tests as above; then the deletions; then green.
- [x] Commit: `feat(web): a page renders whole, because nothing it reads is slow`.

---

**Record, 2026-09-07.** Eleven `loading.tsx` files, every Suspense boundary over a catalogue read, and
`modules/storefront/skeletons.tsx` are deleted. Cache Components went with them: it is the feature those boundaries
exist for, it had nothing left to cache, and it forbids the plain dynamic rendering a page that reads a cookie now wants
— the build says so outright. The pages await their own bodies rather than rendering async components as elements, which
is also what lets a test render them. Measured on the built site: zero skeletons in the HTML of every page, and a click
paints the destination's heading in 111 ms with no intermediate state, against `apps.apple.com`'s 137 ms and our own 391
ms behind seventeen skeletons the day before. Pages serve in 11–143 ms from the indexer's own snapshot.

# Phase F — the store as a rewrite

### ~~Task 11: middleware, and a page per store~~

Superseded on 2026-10-19 by Task 16, the same work rewritten after this approach was measured and reverted.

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

- [x] Failing tests as above; then the workflow; then green.
- [x] Commit: `ci: the indexer runs in Actions, publishes the snapshot and asks for a deployment`.

**Record, 2026-09-07.** `index.yml` runs every six hours: it downloads the published snapshot, indexes, publishes the
next one to the `snapshot` release and asks Vercel for a deployment. The build is
`ALTSHELF_SNAPSHOT=apps/web/catalogue.db pnpm snapshot:pull && …`, and `outputFileTracingIncludes` carries the file into
the function, because a path is not an import and Next traces imports. `pnpm snapshot:pull` and `pnpm snapshot:build`
are what a clone needs; the pull refuses cleanly when nothing is published yet, which is what a build should do rather
than ship an empty site.

### Task 13: Neon and Postgres leave

**Files.** Delete the Postgres schema, the migrations, the PGlite harness and the drivers from
`packages/db/package.json` and the catalog in `pnpm-workspace.yaml`; remove `DATABASE_URL` and the `PG*` variables from
the env schema, the workflows and the documentation; update `README.md`, `CONTRIBUTING.md`, `CONTEXT.md` and the
`AGENTS.md` files that name Postgres. Tests: the env schema's test, and a convention test that no manifest depends on
`pg`, `@neondatabase/serverless` or `@electric-sql/pglite`.

- [x] Failing tests as above; then the deletions; then green.
- [x] Commit: `chore: Neon and Postgres leave the project`.

---

**Record, 2026-09-07.** `pg`, `@neondatabase/serverless`, `@electric-sql/pglite`, `@types/pg` and `drizzle-kit` are out
of the catalog and every manifest; `DATABASE_URL` is out of the env schema, the three workflows, the Playwright config
and the documentation. CI and the end-to-end job no longer start a Postgres service.

# Phase H — the gate

### Task 14: the gate, and the navigation measured

- [x] `pnpm check`, every unit suite, the story suite, the end-to-end suite on a fresh build, `pnpm size-limit`,
      Lighthouse; the snapshot's size and build time recorded; a navigation probe on the built site against Apple's 137
      ms and its one request, with the numbers written here; `pnpm plan:status`; the pull request opened.

**Record, 2026-09-07.** A full run over all 285 registry sources took 32 seconds — 188 answered, 97 failed, which is the
quarter that is always offline — and produced a 15.8 MB snapshot, 3.8 MB gzipped: 8,035 apps, 3,642 catalogue rows,
10,894 versions, 1,175 news items. Of those catalogue rows 3,221 carry kinds and 2,047 carry screenshots, where the copy
of production taken four days earlier had none and 361. Reads on it: the recent shelf in 0.03 ms.

The gate: `pnpm check` green; 136 database, 1,265 web, 188 indexer, 486 core, 201 CLI, 82 registry, 17 lint and 6
constants unit tests; 172 end-to-end on a fresh build against a seeded snapshot, Chromium and WebKit; `pnpm size-limit`
548.55 KB of 550. Served from the full snapshot on the built site: the home in 61 ms, Apps in 42, the directory in 73,
News in 64, a search in 20, an app page in 32, a source page in 40 — and zero skeleton markers in any page's HTML. A
click paints the destination's heading in 130 ms with no intermediate state, against `apps.apple.com`'s measured 137 ms.

Left for the user, because neither is ours to do: the first `index.yml` run has to publish the snapshot release before a
deployment can build (the pull refuses cleanly until then), and `VERCEL_DEPLOY_HOOK` has to be set for a run to ask for
the deployment that serves what it published.

### Task 15: the delivery, proven on Vercel

- [x] The snapshot published, the deploy hook made, and a deployment built and served from the file rather than a
      database.

**Record, 2026-09-08.** The `snapshot` release now carries a 15.8 MB `catalogue.db` from a full index run. The Vercel
deploy hook exists and `VERCEL_DEPLOY_HOOK` is set as a repository secret, so a scheduled run can ask for the deployment
that serves what it published.

Two things the first deployment taught, both fixed and both worth keeping in mind:

- A release asset on a **private** repository answers 404 to an anonymous request. The ADR had said no token was needed,
  which was wrong. A download now takes `GH_TOKEN` when a caller has one and otherwise mints an installation token from
  the App credentials a deployment already carries for the submit flow — so nothing new had to be stored anywhere.
  `snapshot-credential.ts` holds that precedence and is tested without the App's key.
- Vercel's build runs from the app's root directory, not the repository's, so `$PWD` and a root package script were both
  out of reach. The build command is now
  `ALTSHELF_SNAPSHOT="$PWD/catalogue.db" pnpm --filter @altshelf/indexer run snapshot:pull && …`.

Verified on the deployment (`cdaf81f`, preview): the build pulled 16,132 KB in about a second with no secret of its own,
and the home, Apps, Sources, News and a search all answer 200 with their real content and **zero skeleton markers**.
Warm responses are 0.55–0.83 s from Cyprus to iad1, which is the transatlantic round trip and the function call rather
than the render — the same pages render locally in 20–73 ms. Putting a `Cache-Control` on them so the CDN answers
instead is the next improvement and is deliberately not in this milestone: the store cookie means it has to carry a
correct `Vary`, and getting that wrong serves one reader's store to another.

Left for the user: the eighteen Neon variables Vercel still holds belong to the Neon integration and nothing reads them;
removing them is part of disconnecting Neon, which is theirs to do.

## Milestone acceptance

No module the runtime loads imports a database driver. Every page renders whole, with no skeleton for data, from a
snapshot the deployment carries. A navigation fetches one payload and paints the destination without a loading state.
The indexer runs in Actions, publishes the snapshot and triggers the deployment that serves it. `DATABASE_URL` appears
nowhere. `pnpm check`, `pnpm test` and `pnpm e2e` green.

### Task 16: the store in the path, so the edge can cache a page

**Superseded on 2026-10-19** by milestone 4e's Tasks 16b and 16c (ADR 0048). Nothing below is to be built from here.

**Why it is not here.** Every catalogue page is rendered per request because it reads the store's cookie, and those
responses cannot be cached at the edge: measured on 2026-09-08, Next replaces `Vary` on a dynamic response, so neither
`headers()` nor middleware can add `Vary: Cookie`. Middleware _can_ set `Cache-Control`, and a `public` one without that
`Vary` would serve one reader's store to another — a correctness bug, so it was reverted rather than shipped.

**Files.** Move `app/[locale]/(hub)` under a `[store]` segment; rewrite onto it in `proxy.ts` from the cookie, so the
address a reader sees and shares is unchanged; read the store from `params` rather than `cookies()`, which is about
twenty-six `PageProps` sites and the pages that pass it down; `generateStaticParams` over the four stores. Tests: the
store page tests, a middleware test, and the cache header on a built response.

- ~~Failing tests as above; then the segment; then green, and the header measured on a deployment.~~
- ~~Commit: `feat(web): each store is its own page, so the edge can cache one`.~~

## Deferred out of this milestone

- Splitting the snapshot per route. Thirteen megabytes needs no splitting; a catalogue ten times the size would.
- A search service. FTS5 in the snapshot answers in a tenth of a millisecond at this size.
