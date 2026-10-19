# AltShelf Milestone 4 — the storefront

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** complete — parts 1 to 4 are merged ([#8](https://github.com/STiXzoOR/altshelf/pull/8),
[#9](https://github.com/STiXzoOR/altshelf/pull/9), [#10](https://github.com/STiXzoOR/altshelf/pull/10)) and the closing
pass as [#11](https://github.com/STiXzoOR/altshelf/pull/11); the maintainer confirmed the last open steps on 2026-10-19.

**Goal:** deliver spec §16 milestone 4 — the storefront on Base UI and Luma, the responsive dialog family, the
`(single)` route group and `(hub)/sources/<slug>` trees, a story per component, and a complete `DESIGN.md` published
with `brand.css` — the App Store's design language, built in shadcn and Tailwind at phone, tablet and desktop sizes (ADR
0035).

**Architecture:** four layers, each testable without the one above it. The token layer is one stylesheet declaring
shadcn's names and nothing else (ADR 0036). The primitive layer is shadcn `base-luma` in `packages/ui`, which is Base UI
underneath — it owns behaviour, focus and ARIA, and it cannot import Next. The storefront layer composes those
primitives in `apps/web/components/storefront/` (ADR 0037), where it can use `next/image`, `next/link` and server
rendering. The route layer depends only on `data/repository`, so a page never knows what is behind it. It has one
implementation, `db`; single-source mode's is deferred to milestone 8 (ADR 0038). Data flows one way: tokens →
primitives → storefront → routes, and no arrow points back.

**Tech Stack:** shadcn CLI 4.20 (`style: base-luma`, preset `b1tfN9rG6`), `@base-ui/react` 1.7, Tailwind CSS 4,
Hugeicons, next-themes, React 19 with the compiler, Next.js with `cacheComponents`, Storybook 10.6 with
`@storybook/nextjs-vite`, vitest + Testing Library + jsdom + axe, Playwright on Chromium and WebKit.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md`. §8 is the UI package contract, §7 the web app, §15 the review
gate, §18 the localisation rules milestone 5 will need. Read the section a task cites before starting it.

**Reference for content, layout and behaviour:** the Astro site in the `altsource` checkout — 21 components in
`site/src/components/*.astro` (534 lines total) over a 452-line `site/src/styles/global.css`. **Its path is
machine-local and must never enter a commit**: every task and script reads it from `$ALTSOURCE_DIR`.

**Patterns:** `docs/patterns/components.md`, `design-system.md`, `storefront-review.md`, `localisation.md`, `data.md`,
`code-style.md`. §4 and §5 of `code-style.md` are lint errors and `lint/altshelf-style.mjs` cites them by number.

---

## Decisions taken before this plan

All six were put to the maintainer on 2026-09-03. Tasks depend on them, so they are recorded here rather than left in a
conversation.

1. **Superseded by ADR 0035.** This once required strict pixel parity on six gated screens. It now reads: the App
   Store's design language on every screen, built in shadcn and Tailwind. Nothing is measured from the Astro stylesheet,
   and every screen is designed to App Store standards rather than to a baseline.
2. **Primitives own behaviour, and the framework owns the rest.** A component is built on the primitive, never
   transcribed from Astro markup. Base UI supplies focus management, ARIA and the shell; sizes, radii and spacing come
   from Tailwind's own scales (ADR 0036); a bare `<button>` or a hand-rolled wrapper is a bug.
3. **Six primitives beyond spec §8.2 are adopted:** `sidebar`, `item`, `empty`, `input-group`, `button-group` and
   `toggle`, plus `spinner` and `direction`. Each replaces markup this milestone would otherwise hand-write. Verified
   Radix-free and vaul-free under `base-luma`.
4. **The key colour is AltStore's teal.** `#0f7e82` light, `#6fb49f` dark, replacing `#007aff`/`#0a84ff`. It appears on
   every screen and is the clearest signal that AltShelf belongs to the AltStore ecosystem rather than imitating
   Apple's.
5. **shadcn's token names are the only vocabulary**, and since ADR 0036 there are no additions to them at all. The iOS
   semantic set maps onto `--background`, `--foreground`, `--muted-foreground`, `--card`, `--muted`, `--secondary`,
   `--border`, `--sidebar`, `--primary` and `--destructive`; four of the Astro tokens dissolve into Tailwind opacity
   modifiers; the seven that were kept as "concepts shadcn does not model" were removed in turn.
6. **Colours are stored in OKLCH.** §8.3 originally forbade the conversion out of caution about the pixel gate. That
   caution was unfounded and checkably so: the gate compares rendered pixels, not stylesheet text, and all thirty-two
   measured colours round-trip to their exact 8-bit sRGB values through culori, losslessly, even at three decimal
   places. Task 2 converts them and adds the round-trip test that keeps it true. ADR 0033.
7. **`sidebar` is adopted without its cookie.** shadcn's `SidebarProvider` persists open state to a `sidebar_state`
   cookie, and the registry's RSC example reads it in the layout. Spec §7.2 requires that no page read cookies or
   headers, because a cookie read makes every page dynamic and defeats the static shell. State goes through
   `use-preference` and localStorage, as §7.3 does for every other preference.

## Global Constraints

Every task's requirements implicitly include this section. Values are copied verbatim from the spec, `CLAUDE.md` and the
pattern files.

1. **No `index.*` file anywhere, and no barrel.** Each package lists modules in its `exports` map and consumers
   deep-import. `packages/ui` exports `./styles/globals.css`, `./postcss.config`, `./lib/*`, `./components/*` and
   `./hooks/*`; there is no `./storefront/*`, because the storefront is the app's.
2. **No `lucide-react`.** It arrives as a dependency of the `base-luma` style itself, so every component installed from
   the registry must have its lucide imports swapped for `Icon` from `@altshelf/ui/components/icon` with a Hugeicons
   icon. `lucide-react` never enters a manifest. The `no-lucide` lint rule fails on any import.
3. **No Radix and no `vaul`.** Base UI only, including phone sheets. The `no-radix` rule covers re-exports and dynamic
   imports too.
4. **Dependency versions live in the catalog** in `pnpm-workspace.yaml` and nowhere else. A manifest says `catalog:`.
5. **A workspace declares only what it imports.** A declared dependency with no consumer fails knip.
6. **Tests are not colocated.** Each workspace's `__tests__/` mirrors its source tree; stories live in
   `apps/web/stories/` and `packages/ui/stories/`; end-to-end tests in `apps/web/__e2e-tests__/`; conventions tests in
   `apps/web/__tests__/conventions/`. Component tests render through `apps/web/__tests__/helpers/render.tsx`, which
   supplies `next/image`'s configuration by context.
7. **vitest only**, from the `tooling/vitest` presets. `vi.*` for mocks; HTTP is mocked with MSW, never by replacing
   `fetch`.
8. **Conventional Commits**, subject at most 100 characters, scope from `web`, `ui`, `core`, `db`, `indexer`,
   `registry`, `cli`, `constants`, `stix`, `docs`, `ci`, `lint`. There is no `spec` scope — a spec edit is `docs`.
   Beware a wrapped body line that starts `word:` — conventional-commits-parser reads it as a trailer.
9. **No changeset is required by this milestone.** It touches neither `@altshelf/core` nor `@altshelf/cli`. Do not add
   one; the CI gate exempts pull requests that change neither.
10. **`packages/ui/src/styles/globals.css` is the only definition of a design token.** `DESIGN.md`'s frontmatter and
    `packages/ui/tokens.dtcg.json` are generated from it by `pnpm design:sync` and are never hand-edited.
11. **Nothing technical appears on screen:** no bundle identifiers, file names, JSON, hashes or build numbers.
12. **No absolute local path, home directory or machine name ever enters a commit.** The Astro checkout is reached
    through `$ALTSOURCE_DIR` with no default.
13. **Nothing is deferred silently.** Anything left undone is recorded against a milestone in "Deferred out of this
    milestone".
14. **React 19:** `ref` is a regular prop — no `forwardRef` — and the React Compiler is on, so no hand-written `useMemo`
    or `useCallback`.
15. **Compose classes with `cn`, never a template literal.** Every part of every component carries `data-slot`.
16. **No arbitrary Tailwind values.** A value needed often enough to type belongs in `globals.css` as a token.
17. **Components arrive through the CLI**, never by hand: `pnpm ui:add <name>`. Intentional divergence from the registry
    is recorded in `docs/ui-drift/<component>.md` and indexed in `docs/ui-drift/README.md`.
18. **Accessibility is binding:** skip link, visible focus, ARIA tabs and dialogs, `readableTint`, reduced motion,
    `aria-live` for filter and search counts, increased-contrast and reduced-transparency media queries. axe runs in
    component tests and in Playwright.

## What Parts A and B delivered

Both are complete. Their task bodies are removed rather than left to contradict the result: three decisions taken while
they ran changed what "done" meant, and a plan that still describes the older shape is worse than no plan.

**ADR 0035 — the App Store is the target, not the Astro site.** The pixel gate is withdrawn. The Astro components are
the reference for content, layout and behaviour; their stylesheet is not a source of values.

**ADR 0036 — the token vocabulary is shadcn's and holds nothing else.** The seven tokens this plan's token-mapping table
used to define are gone: `--footer` is `bg-muted`, `--ribbon` is `text-muted-foreground`, `--material` is
`bg-background/80` with `backdrop-blur-xl`, `--sheet-wide` is a `max-w-*` step, `--tint` and `--on-tint` are `--card`
and `--primary`, and the two type scales behind twenty-one `t-*` utilities are Tailwind's `text-*`. Breakpoints, shadows
and easings are Tailwind's too, so `lg` is 1024px. `readableTint` left the UI package with the tint it served;
`@altshelf/core/colors` still exports it for consumers of the feed format.

**ADR 0037 — the UI package holds primitives, and the storefront lives in the app.** Every storefront component is in
`apps/web/components/storefront/`, its hooks in `apps/web/hooks/`, its stories in `apps/web/stories/`. They use
`next/image` with a registry-derived `remotePatterns` allowlist, `next/link`, and server rendering by default.

### Part A — tokens and primitives

`feat/m4-part-1-tokens-and-primitives`, [PR #7](https://github.com/STiXzoOR/altshelf/pull/7), all checks green.
Thirty-five primitives through the CLI, the one scrim, six hooks on usehooks-ts, the responsive dialog family, the view
transition wrapper, and the sidebar without its cookie (ADR 0032). `card` and `aspect-ratio` were added later, during
Part B, when the cards that needed them were built.

### Part B — the storefront components

Thirty-four components, each with a story, on `feat/m4-part-2-storefront-components`. The gate passes: `pnpm check`
10/10, `pnpm test` (ui 120, web 407), `build-storybook`, `pnpm exec knip`, and
`pnpm --filter @altshelf/web test:stories` at 73/73 in Chromium with axe at error level.

**Three components this plan named were never built**, each because the registry already had them:

| Named           | Is actually                                                                                                                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pill`          | `Button`. Luma's base is `rounded-4xl` — 26px on a 32px control — so the default variant already is the Get pill. A label inside a row that is itself the link is `buttonVariants({ size: 'sm' })` on a `span`.              |
| `sheet`         | `ResponsiveDialog*` composed directly. The wrapper was the family's own header, body and footer with a border and some padding written over them, plus a close button the dialog shell renders and a drawer should not have. |
| `notice-dialog` | `confirm-dialog`, with its props passed straight through.                                                                                                                                                                    |

**Two the plan did not name were needed:** `app-icon` and `source-icon`, because artwork has two fallbacks and a round
mark is not a squircle; and `segmented`, which the store switch and the theme toggle share.

**What the story gate caught**, once `--muted-foreground` reached AA and axe could run at full strength: text over the
key colour at 2.9:1, the `soft` button variant at 4.25:1, a scrolling region that could not be focused, and two stories
putting links inside a `role="list"`.

**Deliberate non-uses, recorded in `docs/ui-drift/`:** `carousel` and `scroll-area` for the shelf (embla replaces native
scrolling with transforms — the viewport is `overflow-hidden` and the source contains no `scroll-snap` at all); `avatar`
for the app icon (it mounts no `img` until the artwork has loaded and preloads eagerly, so `loading="lazy"` never
applies); `@coss/segmented-control` and every other third-party registry component, because each brings its own `button`
and `utils` beside Luma. `@cubby-ui` is configured for one item that survives triage, `qr-code`, and even that is a slot
the page fills rather than something a sheet owns.

# Part C — the storefront routes and the data seam

Lands as one pull request: `feat(web): milestone 4 part 3 — the storefront routes and the data seam`. Finished when
every source page renders from the database and the end-to-end matrix is green on Chromium and WebKit.

**Single-source mode is deferred to milestone 8 — ADR 0038, taken on 2026-09-03 while this part was starting.** Tasks
32, 34 and 36 are struck out below rather than deleted, so the numbering the earlier tasks reference still means what it
did. What remains is the seam, the database behind it, the shell, the `(hub)/sources/[slug]` tree, the matrix and the
gate.

Read `docs/patterns/data.md` before starting. The rules that bind every task here: server-first rendering, no page reads
cookies or headers, and third-party feeds are fetched only by the indexer's fetcher — with no exception now that
single-source mode is not being built, so the one-fetcher allow-list stays at one entry.

### Task 30: the repository seam ✅

The seam is what stops a page coupling itself to the schema, and what a second implementation would satisfy if
single-source mode is ever built. It comes first, and nothing above it may import `@altshelf/db` directly.

**Files:**

- Create: `apps/web/data/repository.ts`, `apps/web/data/types.ts`, `apps/web/data/database.ts`
- Create: `apps/web/__tests__/conventions/one-repository.test.ts`
- Test: `apps/web/__tests__/data/repository.test.ts`

**Interfaces:** `CatalogRepository` and `repository()`. The plan's own "Interfaces between tasks" section was removed
with Parts A and B, and its type names were stale in any case: `@altshelf/constants/catalog` already ships `SourceView`,
`AppView`, `Listing`, `CarrierView` and `NewsItemView`, and its doc comment names `apps/web/data/types.ts` as what maps
a row _to_ one of those. So `data/types.ts` holds the mappers plus the composites constants has no reason to know about
— `SourceDetail`, `AppDetail`, `VersionView`, `NewsItem` — and no view type is re-declared. They are plain interfaces
rather than zod-inferred: a row is already typed by Drizzle, and validating our own database at read time buys nothing.

- [x] **Step 1: write the failing conventions test.** Written as the sibling of `one-fetcher.test.ts` — one aggregate
      assertion naming the offenders, not one `it` per file. It guards `app/`, `components/`, `data/`, `hooks/`, `lib/`
      and `modules/`, and allows two importers: anything under `data/`, and `app/api/cron/index/route.ts`, which writes
      rather than renders and needs the pooled driver the seam has no reason to offer.

- [x] **Step 2: run to verify it fails.** It fails on "has a data layer to know it", which is the honest red: the guard
      itself passes trivially today, so the assertion that earns the commit is that the layer it names exists.

- [x] **Step 3: write the failing repository test** — `repository()` throws a named `ConfigurationError` when
      `DATABASE_URL` is absent, because a storefront that renders empty reads as a source with no apps. The
      `ALTSHELF_MODE` half of this step went with ADR 0038.

- [x] **Step 4: define the types and the interface**, with stubs that throw `new Error('not implemented')` so Task 31
      has something to satisfy. The row mappers are Task 31's: knip fails an export nothing consumes, so they cannot
      land a commit early.

- [x] **Step 5: run to verify it passes**, commit — `feat(web): add the catalogue repository seam`

### Task 31: the database implementation ✅

**Files:** create `apps/web/data/db/{source,app,news}.ts`; test `apps/web/__tests__/data/db/*.test.ts`.

`@altshelf/db` had no seam for news or for an app's version history, and `docs/patterns/data.md` forbids the app writing
its own Drizzle. Both were added there first, with their own PGlite tests: `repository/news.ts` orders newest first with
nulls last, and `repository/versions.ts` orders by the feed's `position` rather than by the version string.

- [x] **Step 1: write the failing cache-tag test.** §7.2 fixes which tags each query carries, and the indexer already
      calls `revalidateTag` with them — milestone 3 shipped that side. If a tag here is wrong, a source updates and the
      page never changes, which is invisible until someone complains. `sourcesOf`, tagged `catalog`, is milestone 5's
      sources directory and is not built: knip fails an export with no consumer.

- [x] **Step 2: run to verify it fails.** Twenty-three tests, all on `not implemented`.

- [x] **Step 3: implement** each function as `'use cache'` with `cacheLife('hours')` and the tags above, reading through
      `@altshelf/db`'s repository and mapping rows to the view types. Health is derived from the indexer's own
      `failuresCovering(7)` rather than from a number written here, so what a visitor is told and what a maintainer is
      paged about cannot drift apart.

- [x] **Step 4: run to verify it passes.** The tests need a real Postgres, so they run in a vitest project of their own
      on the `databaseProject` preset — one fork, shared modules, `sequence.groupOrder: 1`, which vitest requires when
      two projects differ in worker count. The `handle` and `cacheTag` seams are replaced from one shared helper rather
      than per file, because that project shares its module graph.

- [x] **Step 5:** commit — `feat(db): add the news and versions repositories`, then
      `feat(web): read the catalogue from the database under cache tags`

### ~~Task 32: the single-source implementation~~

**Deferred to milestone 8. ADR 0038.** `apps/web/data/single/*` is not built, `@altshelf/core` is not called at request
time anywhere, and `one-fetcher.test.ts` keeps its single entry rather than gaining the exemption this task would have
added.

### Task 33: the root shell ✅

The defaults are served as attributes on `<html>` rather than left for the script to add. `Sensitive` blurs on
`data-nsfw` being _present_, so an absent attribute is unblurred artwork — a reader with JavaScript off must still get
the blur, and the script narrows a stored preference rather than establishing the safe answer.

**Files:** modify `apps/web/app/layout.tsx`; create `apps/web/app/globals.css` and
`apps/web/modules/shell/preference-script.tsx`; test all three.

- [ ] **Step 1: write the failing test.** §7.3's contract. Assert: one `<script>` with an `id` in the head, at most
      twenty lines, no dependencies; it sets `html[data-store]` and `html[data-nsfw]` from localStorage before paint;
      next-themes runs with `attribute="class"` and `storageKey="theme"`; a malformed localStorage value falls back to
      the default rather than throwing; the skip link is the first focusable element; `color-scheme` is set. Assert the
      script contains no `document.write` and reads localStorage inside `try`/`catch`, because a browser with site data
      blocked must still paint.
- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: create the app's own stylesheet.**

`apps/web` has none today. §8.3: it opens with a bare `@layer` statement pinning the cascade order **before** any
`@import`, then imports `@altshelf/ui/styles/globals.css`. Get that order wrong and Tailwind decides layer precedence
for itself, so component classes start losing to utilities unpredictably — and screens then break in ways that look
random. Test that the first non-comment line is the `@layer` statement.

- [ ] **Step 4: build the layout and the script.**
- [ ] **Step 5: run to verify it passes.**
- [ ] **Step 6:** commit — `feat(web): add the root shell and the preference script`

### ~~Task 34: the `(single)` route group~~

**Deferred to milestone 8. ADR 0038.** A route group is invisible in the URL, so `(single)/page.tsx` is `/` and would
collide with milestone 5's hub home; the shape that resolves it is decided when the mode is built. `/` keeps the
placeholder page until milestone 5.

### Task 35: the `(hub)/sources/[slug]` tree ✅

Two things the build taught. Cache Components treats reading `params` as request-time work, so a page that awaits them
with no boundary above it cannot be prerendered at all; `loading.tsx` is that boundary, and every route now builds as a
partial prerender rather than as a dynamic one. And `SidebarProvider` is a `w-full` flex row, so it wraps the page
rather than sitting beside it — as a sibling it took the whole width and squeezed the content to nothing, which the
end-to-end matrix found and no unit test could.

No group `layout.tsx`: the chrome needs the source's name and app count, so it lives in the pages. A layout could own it
— layouts receive `params` — at the cost of a slot for the per-page hero, which is more machinery than one milestone of
five pages earns.

**Files:** create
`apps/web/app/(hub)/sources/[slug]/{page,apps/page,apps/[bundleId]/page,apps/[bundleId]/versions/page,news/page}.tsx`
plus the group `layout.tsx`.

- [ ] **Step 1: write the failing test per page** — the same five shapes against the db repository, plus: the `(hub)`
      shell renders the sidebar and tab bar with Home, Apps, Sources, News and Settings; a slug absent from the database
      renders `notFound()`; the source header shows the trust badge and health dot from Task 25; these pages are **not**
      enumerated in `generateStaticParams`, per §7.2, so assert the file exports none.
- [ ] **Step 2: run to verify they fail.**
- [ ] **Step 3: build them.** New surface, so App Store design freedom applies — this is where the source storefront
      gets the treatment the Astro site never had.
- [ ] **Step 4: run to verify they pass.**
- [ ] **Step 5:** commit — `feat(web): add the hub source storefront pages`

### ~~Task 36: `proxy.ts`~~

**Deferred to milestone 8. ADR 0038.** There is one mode, so there is nothing to gate and nothing to rewrite. No
`proxy.ts` ships in this milestone.

### Task 37: the end-to-end matrix ✅

Thirty-eight tests, green on Chromium and WebKit. They found four real defects: the sidebar wrapper above, the store
filter's missing CSS rule (the attributes had been on the rows since Part B and nothing acted on them), and two click
interceptions that followed from the first.

The suite needs a database, which the plan did not anticipate — single-source mode was what would have rendered from a
feed alone, and ADR 0038 deferred it. `e2e.yml` now starts Postgres in a container, applies the real migrations and
seeds the same three apps the stories use; `@altshelf/db` gained a named `local` driver, because Neon's own drivers
speak HTTP and WebSocket rather than the wire protocol.

**Files:** create `apps/web/__e2e-tests__/{storefront,sheets,preferences}.spec.ts`, replacing `home.spec.ts`.

- [ ] **Step 1: write the failing specs.** Eight widths — 320, 360, 375, 430, 768, 1024, 1280, 1920 — times two schemes,
      on Chromium and WebKit. Per §15: no horizontal overflow on any page this milestone ships; sheets open and close;
      the store switch hides and shows rows; the blur reveals; a dismissed notice stays dismissed across a reload. The
      overflow assertion is
      `expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)`, run on
      every page at every width — that one line catches most of what a port breaks.
- [ ] **Step 2: run to verify they fail** — `pnpm e2e`.
- [ ] **Step 3: fix what they find.** Expect real failures here; a 320px width finds the component that assumed 375.
- [ ] **Step 4: run to verify they pass** on both engines.
- [ ] **Step 5:** commit — `test(web): add the storefront end-to-end matrix`

### Task 38: Part C gate ✅

- [ ] **Step 1:** `pnpm check` && `pnpm test` && `pnpm e2e`
- [ ] **Step 2:** `pnpm build` — the static shell prerenders and no page is dynamic. Read the build output and confirm
      every route is marked static or PPR, not dynamic. A page that turned dynamic means something read a cookie or a
      header; find it before merging.
- [ ] **Step 3:** `pnpm size-limit` — §7.10's client budget
- [ ] **Step 4:** open the pull request: `feat(web): milestone 4 part 3 — the storefront routes and the data seam`

---

# Part D — the review pass, DESIGN.md and the milestone gate

Lands as one pull request: `feat(ui): milestone 4 part 4 — the review pass and the design document`. This is the part
that closes the milestone and lets the Astro site retire.

### Task 39: the storefront review pass — partly the maintainer's

The mechanical half is green: `pnpm --filter @altshelf/web test:stories` runs axe at error level over 73 stories in both
schemes, and the end-to-end matrix asserts structure at eight widths on two engines. **The visual judgement at the three
sizes is not something a test makes**, so the review below is the maintainer's, in Storybook.

### Task 39 as written

ADR 0035 withdrew the pixel gate. What replaces it is this pass, and it is the last chance to catch a screen that lost a
piece of design during the rewrite.

**Files:** `apps/web/__e2e-tests__/layout.spec.ts`

- [x] **Step 1: walk every component's story** at the three sizes in `docs/patterns/storefront-review.md` and in both
      schemes. Storybook is already built by the Part B gate; this is a human pass over it, not a script. Done on
      2026-09-04 as milestone 4b's Task 37: every page captured at 390, 834 and 1440 px in both schemes beside the App
      Store's own, five defects found and fixed, and the findings recorded there
      (`docs/plans/2026-09-04-altshelf-m4b-app-store-layout.md`). That pass is the review this step was owed.
- [x] **Step 2: write the structural assertions** the matrix in §15 now asks for, at the eight widths in two schemes: no
      horizontal overflow on any route, the sidebar present from 1024px and absent below, the tab bar present below
      1024px and absent above, a sheet opening as a drawer under 640px and a centred dialog above. Written as
      `apps/web/__e2e-tests__/layout.spec.ts`; overflow stayed in `storefront.spec.ts`, which already held it. Reading
      order was added too, as §15's storefront-review row asks, and asserted as document order rather than by pressing
      Tab: WebKit does not move focus to links on Tab unless Safari's setting says so, so the keypress asserted a
      browser preference rather than the page.
- [x] **Step 3: run** `pnpm e2e` on Chromium and WebKit. 20 assertions green on both, 62 across the whole suite.
- [x] **Step 4: commit** — `test(web): assert the storefront's structure at every width`

**What the pass found.** Run against the published site rather than the fixtures, three pieces of content the reference
carries had been lost in the rewrite, and all three are fixed in
`fix(web): restore the developer, word the category, and size in gigabytes`:

1. **The developer name was on no page.** `app-row.tsx` renders `subtitle ?? developer` and every STiX app has a
   subtitle, so the fallback never fired; the app page never passed one at all, though `ribbon.tsx`'s own doc comment
   listed the developer among the strip's terms. The reference shows it twice.
2. **The category reached the screen as its identifier** — "utilities" where the reference says "Utilities", and
   "photo-video" for a category no STiX app happens to use. `CATEGORY_LABELS` is keyed by `Category`, so a ninth
   category cannot be added without words.
3. **A size over a gigabyte read as "1,076 MB".** No store shows four digits of megabytes.

Verified against the live feed at `stixzoor.github.io`, indexed into a local database: all four apps now carry their
developer and their category in words, and Provenance reads 1.1 GB.

### Task 40: account for the design in the pull request

- [x] **Step 1: name what changed** against the Astro site, for a reviewer who knows the old one — not as defects to
      excuse, but so nobody wonders whether a difference was deliberate. The account is below.
- [x] **Step 2: attach the Storybook build** from the Part B gate. `pnpm build-storybook` produces it; attaching it to a
      pull request is the maintainer's. Settled 2026-10-19: the milestone merged as #11 on 2026-09-04, and a build
      attached to a merged pull request no longer serves a review.

#### The account

Every difference below is deliberate. ADR 0035 withdrew the pixel gate, so none of these is a defect against a baseline;
they are choices, and this is where a reviewer who knows the old site can check them.

| The reference did                                    | AltShelf does                                         | Why                                                                                                                                              |
| ---------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| iOS blue, `#007aff` light and `#0a84ff` dark         | AltStore teal, `#0f7e82` light and `#6fb49f` dark     | ADR 0031. The key colour is the clearest signal that AltShelf belongs to the AltStore ecosystem rather than imitating Apple's.                   |
| White label on the Get pill in both schemes          | Black label in dark                                   | `--primary-foreground` inverts to `#000000` in dark: the dark teal is light enough that white on it falls under AA, and §8.3's table holds AA.   |
| Twelve hand-set corner radii                         | One `--radius` at 0.625rem and shadcn's derived scale | ADR 0036. The token vocabulary is shadcn's and holds nothing else; a radius nobody can name is a radius that drifts.                             |
| Control heights measured from the reference          | The button's own `h-6`, `h-8`, `h-9`, `h-10`          | ADR 0036 again: sizes come from Tailwind's scale. A control that is one pixel off the primitive is a control that has left the design system.    |
| Its own breakpoints                                  | Tailwind's, so the sidebar arrives at `lg` = 1024px   | Same reason. `layout.spec.ts` now holds that number at eight widths on two engines.                                                              |
| Binary units labelled GB — 1.08 GB shown as "1.0 GB" | Decimal units — "1.1 GB"                              | The App Store counts a gigabyte as a thousand megabytes, and a size beside a Get button is a reader's number rather than a filesystem's.         |
| The developer under the title _and_ in the strip     | Once, in the strip                                    | The header carries the publisher's subtitle instead; saying the same thing twice above the fold costs a line that the subtitle uses better.      |
| Hand-written markup for dialogs, tabs and the sheet  | Base UI primitives through shadcn                     | ADR 0009. Focus management, ARIA and keyboard behaviour come from the library; a bare `<button>` or a hand-rolled wrapper is a bug (decision 2). |

Two things are new rather than changed, and have no reference equivalent: the notice dialog (§9), and the sensitive
content blur. Both are hub concerns that a single-source site had no need of.

### Task 41: `design:sync`, `brand.css` and the DTCG file ✅

Already satisfied when Part C reached it. Milestone 1's script emits the typography and rounding groups the plan asked
for here, `pnpm design:lint` reports zero errors and zero warnings, and `pnpm design:sync` leaves the frontmatter,
`tokens.dtcg.json` and `brand.css` unchanged. Nothing was needed.

**Files:** modify `packages/ui/scripts/design-md.ts`; create `packages/ui/scripts/brand-css.ts`; modify
`apps/web/package.json`'s `prebuild`; test all three.

- [ ] **Step 1: write the failing drift test.** §15's design-system row: the committed frontmatter and
      `tokens.dtcg.json` must equal what `design:sync` generates from `globals.css`, so the document and the tokens
      cannot disagree.

```ts
describe('design.md is generated, not written', () => {
  it('the committed frontmatter equals the generated one', async () => {
    expect(await generateFrontmatter()).toEqual(committedFrontmatter())
  })

  it('the committed DTCG file equals the generated one', async () => {
    expect(await generateDtcg()).toEqual(JSON.parse(readFileSync(dtcgPath, 'utf8')))
  })

  it('brand.css declares every colour token in both schemes', async () => {
    const css = await generateBrandCss()
    for (const token of colourTokens()) {
      expect(css).toMatch(new RegExp(`:root[^}]*${token}:`))
      expect(css).toMatch(new RegExp(`\\.dark[^}]*${token}:`))
    }
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: extend the sync script.**

Milestone 1 already wired `design-md.ts` to emit the colour and spacing frontmatter and to write
`apps/web/public/brand.css` and `packages/ui/tokens.dtcg.json`, so this step is smaller than it looks. What it does
**not** yet emit is the rest of what §8.5 requires, and `pnpm design:lint` says so today:

```
warning  typography  No typography tokens defined.
info     rounded     No 'rounded' section defined. Corner rounding will fall back to agent defaults.
```

Add both. `typography` carries both scales as `phone-*` and `desktop-*` entries for large-title, title-1, title-2,
title-3, headline, body, callout, subhead, footnote and caption, each with family, size, weight and line height —
generated from the `--fs-*`, `--lh-*` and `--fw-*` properties and the two `@media (min-width: 1000px)` blocks, never
hand-written. `rounded` carries xs 5, sm 9, md 12, lg 17, xl 24 and pill 1000 px from `@theme inline`. `components`
stays a declared omission until the storefront components exist, which is what the lint's fourth finding records.

Then add the `brand.css` copy to `prebuild` beside the existing `DESIGN.md` copy, so `altshelf.app/design.md` and
`altshelf.app/brand.css` are both served. §8.5: those two URLs plus `AGENTS.md` are what an agent needs to build
something on-brand without reading the code.

- [ ] **Step 4: run to verify it passes**, and run `pnpm design:lint` — it must report zero warnings, not just zero
      errors.
- [ ] **Step 5:** commit — `feat(ui): generate the design frontmatter, brand.css and the DTCG tokens`

### Task 42: the `DESIGN.md` body ✅

Eleven of the twelve sections were already written; the Components section was the placeholder. It does not restate the
thirty-five shadcn primitives — they are shadcn's and shadcn documents them, so a copy here is a second thing to keep
current. It records the two layers, what each of the thirty-four storefront components is made of, and points at
`docs/ui-drift/` for the divergences.

**Files:** modify `DESIGN.md` — the twelve body sections of §8.5's table.

- [ ] **Step 1: write the failing structure test.** Assert every one of the twelve headings is present — Overview,
      Colors, Typography, Layout, Elevation & Depth, Shapes, Motion, Components, Copy and voice, Composition,
      Anti-patterns, Do's and Don'ts — that the Components section names every component in `src/storefront/` and
      `src/components/`, and that Anti-patterns is a numbered list, because §8.5 requires a list an agent can check
      itself against.
- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: write the body.** Dark-scheme values go in the Colors table, because the design.md spec has no theme
      modes. The Anti-patterns list must include, numbered: cards inside cards; a second accent; arbitrary Tailwind
      values; Lucide or Radix; gradients or glass on every surface; a centred dialog on a phone; a sheet without the iOS
      curve; tinted text without `readableTint`; an image without `sizes`; an identifier on screen. The Components
      section records, per component, its anatomy, the reference it was measured from, and its story.
- [ ] **Step 4: run to verify it passes**, then `pnpm design:lint` and `pnpm design:sync` and confirm the frontmatter
      did not change — the body is hand-written, the frontmatter is generated, and Task 41's test enforces the line.
- [ ] **Step 5:** commit — `docs: write the DESIGN.md body`

### Task 43: close the milestone

- [x] **Step 1:** `pnpm check`, `pnpm test`, `pnpm e2e`, `pnpm build`, `pnpm exec knip`, `pnpm size-limit`. Green: 1,605
      unit tests across nine workspaces, 73 stories with axe at error level, 62 end-to-end assertions on Chromium and
      WebKit, knip clean, 321.91 KB against the 350 KB guard, and a build whose route table still shows a static shell
      with nothing dynamic but the cron route.
- [x] **Step 2 — measured, and the preview run is still the maintainer's:** `pnpm lighthouse` against a local production
      build, three runs per page, mobile emulation. The numbers are below the task.
- [x] **Step 3: confirm `/sources/stix` carries the same content as today's site.** §16's third acceptance criterion,
      amended when single-source mode was deferred (ADR 0038). Done by indexing the live feed at
      `https://stixzoor.github.io/altsource/source.json` into a local database and comparing the rendered storefront
      against both the feed and the published Astro pages. Source name, subtitle and description, all four apps, both
      news items, every app's version, size, minimum iOS, release date, developer and category: present. No bundle
      identifier reaches the screen. Three differences were content this storefront had lost, and Task 39 records them;
      the rest are the deliberate ones in Task 40's account.
- [x] **Step 4: verify no local path leaked** —
      `git log -p origin/main..HEAD | grep -nE '/Users/|/home/|ALTSOURCE_DIR=' | grep -v '\$ALTSOURCE_DIR'` returns
      nothing but the plans quoting this command back. Constraint 12, and the repository is destined to be public.
- [x] **Step 5: open the pull request** — `feat(ui): milestone 4 part 4 — the review pass and the design document`. Body
      names every deliberate difference from the reference, and carries the Lighthouse numbers. **The maintainer's:**
      the branch `feat/close-milestone-4` is ready and unpushed. Done: merged as #11 on 2026-09-04.

#### The Lighthouse numbers

Medians of three runs per page, mobile emulation, against a local production build.

| Page                 | LCP    | CLS | TBT | Script  | Accessibility |
| -------------------- | ------ | --- | --- | ------- | ------------- |
| `/`                  | 1179ms | 0   | 0ms | 120 KiB | 1.00          |
| `/sources/stix`      | 1113ms | 0   | 1ms | 217 KiB | 1.00          |
| `/sources/stix/apps` | 963ms  | 0   | 0ms | 214 KiB | 1.00          |
| an app page          | 1123ms | 0   | 0ms | 223 KiB | 1.00          |

**Read the transfer encoding before reading the numbers.** Served by `next start`, which gzips, the three storefront
pages fail: LCP 2.56–2.87s against the 2.5s budget, and 251–262 KiB of script against 250 KiB. Served with Brotli, as
Vercel does, every budget passes with the margins above — the built chunks are 314 KiB gzipped and 270 KiB brotli, 14%
smaller, and the LCP element on every page is a paragraph rather than an image, so LCP here is bounded by transfer
rather than by work.

The Brotli figures come from a buffering proxy, which also removes the streaming that PPR does on a real deployment, so
**the LCP column is optimistic and a preview run remains the authority**. The script column is a byte count and is not.

Two things this settles whatever the encoding. **The accessibility category is 1.00 on every page**, which is §7.10's
open question about whether the 0.95 floor can rise: milestone 5's Task 35 now has its answer for the storefront and
needs only to confirm it on the hub's own pages. And CLS is 0 with TBT under 10ms everywhere.

---

## Milestone acceptance

From spec §16. All three must hold before the milestone is closed.

1. **The storefront review pass is complete per §15** — every component reviewed in both schemes at all three sizes,
   every deliberate difference named in the Part D pull request, with the injected normalisation rule printed in the
   report.
2. **The WebKit and Chromium matrix is green** — eight widths, two schemes, both engines.
3. **`/sources/stix` carries the same content as today's site.** Amended from §16's "a single-source deploy of STiX"
   when single-source mode was deferred (ADR 0038). STiX Apps is itself a registry entry (ADR 0003), so the hub page
   proves the same thing and retires the Astro site just as well.

And the milestone's own additions: every UI and storefront component has a story and no axe violations in either scheme;
`DESIGN.md` frontmatter, `tokens.dtcg.json` and `brand.css` are generated and drift-tested; `design.md lint` passes;
`/design.md` and `/brand.css` are served.

## Deferred out of this milestone

Recorded against a milestone, per constraint 13. Nothing here is silent.

| Deferred                                                                                          | Against     | Why                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The `@ogimagecn` registry entry and Open Graph image generation                                   | Milestone 5 | §7.7 puts OG images with the hub pages. The URL §8.1 names 404s and needs finding; the `registries` object is created empty in Task 1 so the slot exists.                                                                                                                                                                                                                                                    |
| Hub home, `/apps` browse and search, canonical app pages, `/sources` directory, `/news`, `/about` | Milestone 5 | §16 assigns them. This milestone ships the `(single)` group and the `(hub)/sources/<slug>` tree only.                                                                                                                                                                                                                                                                                                        |
| The `[locale]` segment and `next-intl`                                                            | Milestone 5 | §18. Every component built here takes strings as props so the segment can be added without touching them.                                                                                                                                                                                                                                                                                                    |
| The submit form and the GitHub App flow                                                           | Milestone 6 | §10. `/submit` is not routed in this milestone.                                                                                                                                                                                                                                                                                                                                                              |
| The AltShelf icon, wordmark, header and Open Graph mark                                           | Milestone 7 | §14 is explicit that the identity is milestone 7's design pass, generated from a brand module. `probably.ninja/altpublisher` is recorded as a reference for it, alongside the AltStore gradient `linear-gradient(315deg, #025267, #0f7e82 50%)`.                                                                                                                                                             |
| An "AltShelf is not affiliated with AltStore" statement                                           | Milestone 5 | No disclaimer exists anywhere in the repository today, and adopting AltStore's brand teal makes one worth having. §9's `/about` page is milestone 5's, and that is where it belongs.                                                                                                                                                                                                                         |
| `manifest.ts`, `robots.ts`, `sitemap.ts`                                                          | Milestone 5 | §7.1 lists them among the routes, but the sitemap enumerates sources, canonical apps and news, and the manifest needs the AltShelf icon from milestone 7. Nothing in milestone 4 can populate either.                                                                                                                                                                                                        |
| The "Deploy your own" README button                                                               | Milestone 8 | §7.9 describes it and §16 assigns the deploy-your-own README section to milestone 8. Task 43 proves the mode works; the button that markets it comes later.                                                                                                                                                                                                                                                  |
| Single-source mode: `data/single/*`, the `(single)` route group and `proxy.ts`                    | Milestone 8 | ADR 0038. A route group is invisible in the URL, so `(single)` and `(hub)` cannot both own `/`, and the proxy had nothing to rewrite to. One repository is one build, so a standalone deployment carries the hub either way. The feature has no users yet and was forcing a milestone 5 routing decision early. The repository seam is built regardless — `docs/patterns/data.md` requires it independently. |
| A hub home at `/`                                                                                 | Milestone 5 | Follows from the above: with no `(single)` group owning the root, `/` keeps the placeholder page this milestone rather than gaining a page that is milestone 5's to design.                                                                                                                                                                                                                                  |
| Keeping `--label-divider` as its own token                                                        | —           | Abandoned, not deferred: reading the Astro stylesheet showed it is used only as the search field's border and the sidebar's edge, which is exactly what `--input` and `--sidebar-border` mean. It maps, and the earlier claim that it could not was wrong.                                                                                                                                                   |
