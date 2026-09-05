# AltShelf Milestone 4b — the App Store layout

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task,
> directly in the session (the maintainer's preference since milestone 6). Steps use checkbox (`- [ ]`) syntax for
> tracking. `pnpm plan:status` rewrites `docs/plans/PROGRESS.md` from those checkboxes; run it after every task.

**Status:** complete — pull request #14

**Goal:** deliver spec §19 — the hub and every storefront page rebuilt to the App Store's own anatomy at phone, tablet
and desktop, measured from `apps.apple.com` on 2026-09-04, on the shadcn Luma primitives and Tailwind's steps, with
publisher colour back as a token pair, every page alive and populated, every state designed, and the four `DESIGN.md`
sections milestone 4 left to the design pass finally written. The bar the user set: "want to look at and say this is
built by Apple engineers. Every detail and interaction counts as well as icons, colors and etc."

**Architecture:** nothing moves. Storefront components stay in `apps/web/components/storefront/` (ADR 0037) on the
primitives in `packages/ui`, which gains no component. Pages stay static shells that stream their data under `catalog`
and `source:<slug>` tags (§7.2). Five reads join the hub seam and one grows a case. The token stylesheet gains the
`--tint` pair and `--radius-icon` (ADR 0040) and nothing else. The Astro checkout is no longer a layout reference;
`apps.apple.com` was measured and §19.2–19.3 carry the numbers beside the Tailwind step that stands in for each.

**Tech Stack:** what is already here — Next 16 with Cache Components, React 19, Tailwind 4, shadcn Luma on Base UI,
Hugeicons, `next-intl`, nuqs, TanStack Query, Drizzle over Neon with PGlite in tests, vitest with Testing Library and
axe, Storybook, Playwright on Chromium and WebKit, Playwright again for the closing capture.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md`. §19 in full is the contract — read the sub-section a task cites
before starting it. §7.2 for caching, §7.4 for browse, §8.2 for the primitives, §8.3 and §19.5 for tokens, §8.5 for
`DESIGN.md`, §9 for sensitive artwork, §15 and §19.10 for the review contract, §18 for strings.

**Reference:** the App Store captures from 2026-09-04 are machine-local (the session's scratch directory) and are not
committed; §19.2 and §19.3 carry every number they contributed. The closing capture in Task 37 makes a fresh set.

## Phases

| Phase | Delivers                                                                     | Branch                      |
| ----- | ---------------------------------------------------------------------------- | --------------------------- |
| A     | The record, the tokens, the view types and the fixtures                      | `feat/m4b-app-store-layout` |
| B     | The five reads, in `@altshelf/db` and the hub seam                           | same                        |
| C     | Eight new components, nine reworked, every one with a story and a test       | same                        |
| D     | Every page recomposed, the chrome, the states, the end-to-end assertions     | same                        |
| E     | The capture at three sizes in both schemes, the fixes it finds, and the gate | same                        |

One branch and one pull request, as milestone 6 was run: the maintainer asked for review at the end rather than per
task, and a squash-merge once CI is truly green.

---

## Decisions this plan takes

1. **Milestone 4b, not a phase of milestone 7.** Milestone 4 is the storefront and its Task 39 — the visual judgement at
   three sizes — is the task still open; this is that judgement, done properly. `plan-status` already reads `1a` and
   `1b`, and §16 keeps eight milestones, so the tracker test holds.
2. **Rows say Get, heroes say Get, chart cards say View.** The App Store's iOS rows say Get and its web lockups say
   View; one word per control across sizes is what a translator and a test can hold. A row is a link to a page and its
   pill is the link's own words (§8.2); the hero's Get is a real control that opens the install sheet. A chart card
   leads to a page and says View, as Top Charts does. **Amended by Task 41 (2026-09-05): rows say View.** On the App
   Store a pill that says Get installs, and a reader who pressed ours was taken to a page instead; the pill now says
   what the press does, and Get stays on the hero and on the Available-from rows, where the press is the deep link.
3. **The hero's ground is the publisher's tint, the artwork is blurred over it.** `apps.apple.com` paints the app's
   colour and AltStore's phone header does the same; the Astro site blurred the first screenshot. Both: `bg-tint` under
   `next/image` of the artwork at `blur-3xl saturate-150 scale-110 opacity-60`, then a shade to black at the foot so
   white text reads over any artwork. A page with no tint gets the key colour, which is AltShelf's own hero.
4. **The tablet keeps the phone's anatomy.** `apps.apple.com` keeps its sidebar to 735 px. An iPad is a tab bar, and
   `layout.spec.ts` already asserts the line at 1024 px. Not changed (§19.1).
5. **Browse with an empty query is the catalogue newest first, through the same handler.** `/api/v1/search` accepts an
   empty or absent `q` and answers the whole catalogue under `sort`, so the browse island changes only its "an empty
   field is not a search" guard. A second endpoint would be a second cache and a second schema for one list.
6. **`Shelf` becomes a discriminated union** — `featured`, `recent`, `popular`, `category` with its id — rather than a
   string id that a page has to parse. One read, one cache entry, one title lookup on the page.
7. **The featured shelf is the catalogue's choice, never a source's.** Apps whose canonical listing has a screenshot, by
   trust rank then recency. A source's `featuredApps` decides only that source's own page (CONTEXT.md — Featured).
8. **Beta reaches the row.** AltStore's own feed lists `AltStore`, `Clip` and `Delta` twice, once as a beta build with
   the same name, which today reads as a duplicate. `AppView.beta` puts a `Beta` badge on the row and in the hero.
9. **The Astro site's phone tinted rows do not come back.** ADR 0040 paints heroes, feature cards without artwork and
   news cards, and nothing else; rows stay on the theme, which keeps a list of a hundred publishers reading as one
   product. **Amended by Task 41 (2026-09-05):** the grouped grey card this decision put under a row was AltStore's, not
   the iOS App Store's, which lists apps flat with an inset hairline; rows are flat now.
10. **`DESIGN.md`'s four sections are written from §19's tables**, not from the code, so the document says what the
    contract says and the code is checked against both.

## Global Constraints

Every task's requirements implicitly include this section.

1. **No `index.*` file anywhere, and no barrel.**
2. **No `lucide-react`, no Radix, no `vaul`.** Icons are Hugeicons through `@altshelf/ui/components/icon`.
3. **No arbitrary Tailwind value.** Every size, gap, radius and colour is a step; §19.2 and §19.3 say which. The only
   new tokens are ADR 0040's three.
4. **A colour is a token, never a literal.** Publisher colour flows through `--tint` and `--tint-foreground` set as an
   inline `style` by `tintPair`, and through nothing else. `bg-black/60`, `text-white` and `bg-white/25` over artwork
   are Tailwind's own palette and are the one place a fixed colour is right, because the ground under them is unknown.
5. **Strings are props** (§18). Every new word goes in `en-GB.json` and `de.json` under its namespace; a component never
   imports `next-intl` (`localisation.test.ts`).
6. **Every part carries `data-slot`.** Every image carries `sizes`. Nothing technical on screen (constraint 11).
7. **Tests are not colocated; vitest only; HTTP through MSW.** Component tests render through `helpers/render.tsx`; page
   tests stub the seam through `helpers/hub.ts` and `helpers/catalog.ts`; reads are tested on PGlite through
   `helpers/catalog-db.ts` and `@altshelf/db/test`.
8. **Test first.** Every task writes the failing test, runs it, implements, runs it again, then commits. No production
   code without a failing test first.
9. **A story for every component, at all three sizes in both schemes**, with representative data from the fixture
   corpus; `story-coverage.test.ts` and `pnpm test:stories` hold it.
10. **Conventional Commits**, scope `web` for the app, `ui` for the stylesheet, `db` for the reads, `constants` for the
    fixtures, `docs` for the record.
11. **No absolute local path, home directory or machine name in a commit.** The capture scripts in Phase E live in
    `apps/web/scripts/` and read their output directory from an argument.
12. **`pnpm check` before every commit**; `pnpm test` after every task; `pnpm plan:status` after every task.

---

# Phase A — the record, the tokens, the types

### Task 1: the patterns and `DESIGN.md`'s four sections

**Files:**

- Modify: `DESIGN.md` (Typography, Layout, Elevation & Depth, Shapes, Motion; the Colors rules; the status line),
  `docs/patterns/storefront-review.md`, `docs/patterns/design-system.md`, `packages/ui/AGENTS.md`

- [x] **Step 1: write the failing test.** Extend `apps/web/__tests__/conventions/design-document.test.ts`: the four
      sections no longer contain the phrase "Milestone 4 owns", the Typography section names every role in §19.2's
      table, the Layout section names `w-64`, `max-w-7xl` and `rounded-icon`, and the Colors section names `--tint`.
- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: write the sections** from §19.2, §19.3, §19.4 and §19.5, in `DESIGN.md`'s voice. Typography is the roles
      table with the App Store's measure beside each. Layout is the geometry table and the three interfaces. Elevation
      is the four sentences of §19.4 and the reason dark carries none. Shapes gains the icon mask token and the
      concentric rule. Motion is §19.4's second paragraph and the reduced-motion contract. The Colors section gains the
      tint pair with the rule that it is set per page and never a literal. `storefront-review.md`'s "exception is
      colour" paragraph gains the tint rule; `design-system.md`'s last section says the measurements now live in
      `DESIGN.md` and how they were made; `packages/ui/AGENTS.md` names the three new tokens as the exception.
- [x] **Step 4: run to verify it passes**, `pnpm check`, commit —
      `docs(web): write the four DESIGN.md sections the     storefront owed`

### Task 2: the tint pair and the icon mask

**Files:**

- Modify: `packages/ui/src/styles/globals.css`, `apps/web/__tests__/conventions/stylesheet.test.ts`,
  `apps/web/__tests__/conventions/token-contrast.test.ts`, `apps/web/__tests__/conventions/token-oklch.test.ts`
- Generated: `DESIGN.md` frontmatter, `apps/web/public/brand.css`, `packages/ui/tokens.dtcg.json` via `pnpm design:sync`

- [x] **Step 1: write the failing tests.** In `stylesheet.test.ts` the vocabulary list gains `tint` and
      `tint-foreground` under a named `OURS` exception with ADR 0040 in the comment; the `@theme` assertion expects
      `['font-sans', 'font-wordmark', 'radius-icon']`; the derived-radius guard exempts a percentage with the reason. In
      `token-contrast.test.ts` `AA_PAIRS` gains `['--tint-foreground', '--tint']`. In `token-oklch.test.ts` both schemes
      gain the two tokens at the key colour's values.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: declare the tokens.** `:root`: `--tint: oklch(0.54 0.08883 198.88)` and
      `--tint-foreground:     oklch(1 0 0)` with the sRGB comments; `.dark`: the dark key pair. `@theme inline`:
      `--color-tint` and `--color-tint-foreground`. `@theme`: `--radius-icon: 22.37%` with the comment that it is the
      iOS icon mask ratio. Run `pnpm design:sync`.
- [x] **Step 4: run to verify they pass**, `pnpm check`, commit — `feat(ui): declare the tint pair and the icon mask`

### Task 3: `tintPair`

**Files:**

- Create: `apps/web/lib/tint.ts`
- Test: `apps/web/__tests__/lib/tint.test.ts`

- [x] **Step 1: write the failing test.**

```ts
describe('tintPair', () => {
  it('keeps a dark tint and puts white on it', () => {
    expect(tintPair('oklch(0.4 0.15 260)')).toEqual({ tint: 'oklch(0.4 0.15 260)', foreground: 'oklch(1 0 0)' })
  })
  it('puts black on a tint that is bright enough for it', () => {
    expect(tintPair('oklch(0.95 0.05 100)')?.foreground).toBe('oklch(0 0 0)')
  })
  it('darkens a tint that reaches neither, along L only, until white reads', () => {
    const pair = tintPair('oklch(0.72 0.19 60)')
    expect(pair?.foreground).toBe('oklch(1 0 0)')
    expect(contrast(pair!.tint, 'oklch(1 0 0)')).toBeGreaterThanOrEqual(4.5)
    expect(toOklchParts(pair!.tint)).toMatchObject({ c: expect.closeTo(0.19, 2), h: expect.closeTo(60, 0) })
  })
  it('accepts the hex a feed publishes and answers oklch', () => {
    expect(tintPair('#7c3aed')?.tint).toMatch(/^oklch\(/)
  })
  it('answers undefined for nothing, so a page falls back to the key colour', () => {
    expect(tintPair(undefined)).toBeUndefined()
    expect(tintPair('not a colour')).toBeUndefined()
  })
  it('exposes the pair as the two custom properties a hero sets', () => {
    expect(tintStyle('oklch(0.4 0.15 260)')).toEqual({
      '--tint': 'oklch(0.4 0.15 260)',
      '--tint-foreground': 'oklch(1 0 0)'
    })
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: implement** on `parseTint`, `contrast` and `toOklchParts` from `@altshelf/core/colors`; the walk is one
      hundred steps of L towards 0 as `readableTint` does. `tintStyle` returns the `React.CSSProperties` object, typed
      through a `Record<'--tint' | '--tint-foreground', string>` cast in one place.
- [x] **Step 4: run to verify it passes**, commit —
      `feat(web): add tintPair, the one way publisher colour reaches a page`

### Task 4: the view types and the fixtures

**Files:**

- Modify: `packages/constants/src/catalog.ts` (`AppView.beta`, `CarrierView.feedUrl`), `apps/web/data/types.ts`
  (`NewsItem.tint`, `toAppView` reads `beta`, `toNewsItem` reads `tint`), `apps/web/data/hub-types.ts` (`Shelf` union,
  `Stats`, `topSources`, `stats` on `HubRepository`), `packages/constants/src/test-support/catalog.ts` (a beta listing
  `DELTA_BETA`, a listing with no screenshots and no subtitle `PROVENANCE`, a tinted `NEWS` item, `SOURCES` gains an
  unreachable one, `CARRIERS` gain `feedUrl`), `apps/web/__tests__/helpers/hub.ts` and `helpers/catalog.ts` (the new
  shapes; `EMPTY` answers the new reads too), `apps/web/lib/api/*` schemas where `CarrierView` is serialised
- Test: `apps/web/__tests__/data/types.test.ts` (new), `apps/web/__tests__/app/api/v1.test.ts` (carriers carry
  `feedUrl`)

- [x] **Step 1: write the failing tests.** `toAppView` carries `beta`; `toNewsItem` carries `tint` when the row has one
      and omits it when it does not; the v1 app response's carriers carry `feedUrl`.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** Every `Shelf` consumer (the home page, `helpers/hub.ts`) moves to the union.
- [x] **Step 4: run the whole web suite** to verify nothing else read the old shape, commit —
      `feat(constants): carry     beta, tint and the carrier's feed on the view types`

---

# Phase B — the reads

### Task 5: `catalog.featured` and the category shelf

**Files:**

- Modify: `packages/db/src/repository/catalog.ts`
- Test: `packages/db/__tests__/repository/catalog.test.ts`

- [x] **Step 1: write the failing tests.** `featured(db, 12)` returns only bundle ids whose canonical listing has at
      least one screenshot, ordered by `minTrustRank` then `latestDate desc nulls last`, never a blocked source's;
      `shelf(db, { category: 'games' }, 15)` returns that category's rows newest first.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** `featured` joins `catalogTable` to `appsTable` on the canonical source id and bundle id and
      to `sourcesTable` for `blocked = false`, with `jsonb_array_length(screenshots) > 0`. `ShelfKind` becomes
      `'recent' | 'popular' | { category: string }`.
- [x] **Step 4: run to verify they pass**, commit — `feat(db): read the featured shelf and a category shelf`

### Task 6: `sources.top` and the directory's order

**Files:**

- Modify: `packages/db/src/repository/sources.ts`
- Test: `packages/db/__tests__/repository/sources.test.ts`

- [x] **Step 1: write the failing tests.** `top(db, 12)` answers unblocked sources with `appCount > 0`, `status = 'ok'`
      first, ordered by `appCount desc`, trust rank, name. `directory` orders healthy sources with apps first, then by
      `appCount desc`, then name, so an offline source with nothing in it is last rather than alphabetical among the
      rest.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** The health ordering is a `case` on `status`, written once and shared by both.
- [x] **Step 4: run to verify they pass**, commit — `feat(db): rank the directory and read the top sources`

### Task 7: search with an empty query

**Files:**

- Modify: `packages/db/src/repository/catalog.ts` (`SearchMatch` gains `'all'`; `searchPage` and `searchTotal` take the
  empty-query branch), `apps/web/lib/api/search-schema.ts` (`q` optional, default `''`),
  `apps/web/app/api/v1/search/route.ts`
- Test: `packages/db/__tests__/repository/catalog.test.ts`, `apps/web/__tests__/app/api/search.test.ts`,
  `apps/web/__tests__/app/api/v1.test.ts`

- [x] **Step 1: write the failing tests.** `searchPage(db, '', { sort: 'recent' })` answers every row newest first with
      the right total and honours `category`, `kinds` and `flags`; `searchPage(db, '', {})` defaults to `recent`; the
      route answers 200 with the catalogue for `/api/v1/search` and `/api/v1/search?q=`, keeps `s-maxage=60`, and still
      answers 400 for a malformed `limit`.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** An empty trimmed query sets `match: 'all'`, which contributes no text condition; the order
      for `'all'` is `sort` with `recent` as the default and `name` as the tie-break. The trigram fallback never runs
      for an empty query.
- [x] **Step 4: run to verify they pass**, commit — `feat(db): answer the whole catalogue for an empty search`

### Task 8: `stats`

**Files:**

- Modify: `packages/db/src/repository/catalog.ts` (`stats(db)`), `packages/db/src/repository/sources.ts`
- Test: `packages/db/__tests__/repository/catalog.test.ts`

- [x] **Step 1: write the failing test.** `stats(db)` answers `{ sources, apps, lastIndexedAt }`: unblocked sources,
      catalogue rows, and the latest `lastFetchedAt` among `status = 'ok'` sources or `null`.
- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: implement** as three counts in one round trip where Drizzle allows, else three awaited selects.
- [x] **Step 4: run to verify it passes**, commit — `feat(db): count the catalogue`

### Task 9: the hub seam

**Files:**

- Modify: `apps/web/data/db/hub.ts`, `apps/web/data/hub.ts`, `apps/web/data/hub-types.ts`
- Test: `apps/web/__tests__/data/db/hub.test.ts`, `apps/web/__tests__/data/hub.test.ts`

- [x] **Step 1: write the failing tests.** `shelvesOf()` answers featured, recent, popular and one shelf per category
      among the three largest, every one tagged `catalog`; a category with fewer than three apps is omitted;
      `topSourcesOf(12)` and `statsOf()` are tagged `catalog`; `searchOf({ q: '' })` answers the catalogue newest first;
      `canonicalAppOf` carriers carry `feedUrl`; `newsOf` items carry `tint`; `hub()` exposes the two new reads.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** `SHELF_SIZE` becomes 15 — five columns of three; `FEATURED_SIZE` 12; `CATEGORY_SHELVES` 3.
      `statsOf` is cached under `catalog` — it is the numbers strip, not the health check, which keeps `lastIndexedAtOf`
      uncached for `/api/health`.
- [x] **Step 4: run to verify they pass**, commit —
      `feat(web): read the featured shelf, the top sources and the numbers`

---

# Phase C — the components

Every task in this phase: the test first, then the component, then its story with the fixture corpus at the three sizes
in both schemes, then `pnpm check` and commit. Every part carries `data-slot`; every string is a prop; every image
carries `sizes`. The story's `parameters.viewport` presets are `phone` (390), `tablet` (834) and `desktop` (1440), added
to `.storybook/preview.ts` in Task 10.

### Task 10: `page-title`, and the hub's nav bar

**Files:**

- Create: `apps/web/components/storefront/page-title.tsx`, `apps/web/stories/storefront/page-title.stories.tsx`
- Modify: `apps/web/modules/hub/chrome.tsx` (renders `NavBar` and `useScrollCollapse` like `StorefrontChrome`, takes
  `title` and `hero`), `apps/web/.storybook/preview.ts` (the three viewports)
- Test: `apps/web/__tests__/components/storefront/page-title.test.tsx`, `apps/web/__tests__/modules/hub/chrome.test.tsx`

- [x] **Step 1: write the failing tests.** The title is the page's `h1` at §19.2's large-title role; the lede renders
      when given; the trailing control renders in the row from `lg` and under the title below it; a `data-slot` sentinel
      follows it. `HubChrome` renders a nav bar whose title is `aria-hidden` until collapsed, with no back link at the
      top of a section, and the `pt-11` clearance on `main` below `lg`.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** The sentinel is `page-title`'s last child and `HubChrome` puts `collapse.ref` on it through
      a `hero` slot, exactly as `StorefrontChrome` does — one mechanism, two chromes.
- [x] **Step 4: run to verify they pass**, story, commit — `feat(web): add page-title and give the hub a nav bar`

### Task 11: `hero`

**Files:**

- Create: `apps/web/components/storefront/hero.tsx`, `apps/web/stories/storefront/hero.stories.tsx`
- Test: `apps/web/__tests__/components/storefront/hero.test.tsx`

**Anatomy (§19.6):** `<header data-slot="hero">` with `style={tintStyle(tint)}`; `bg-tint text-tint-foreground`; a
`data-slot="hero-art"` layer holding `next/image` `fill` of the artwork at
`blur-3xl saturate-150 scale-110 opacity-60 object-cover` inside `Sensitive` when the app is sensitive; a
`data-slot="hero-shade"` `bg-linear-to-b from-transparent via-black/20 to-black/60`; the content row at §19.3's padding:
the icon tile (`app-icon` at size `hero` or `source-icon` at `size-48`, with `ring-2 ring-white/30 shadow-lg`), the
`h1`, the subtitle, the meta line, the actions row, and the optional `ribbon` slot. The desktop layout is the icon on
the left with text beside it, `min-h-72`; the tablet `min-h-52`; the phone stacks the text under the icon row.
`variant: 'app' | 'source'` picks the icon shape and the ribbon placement.

- [x] **Step 1: write the failing tests.** The heading is an `h1` with the name; the tint pair reaches the element's
      style; without a tint no style is set so the key colour shows through; the artwork is blurred and `aria-hidden`
      with `sizes`; a sensitive app's artwork sits inside `Sensitive`; the `Beta` badge shows in the meta line when the
      listing is a beta; the actions render inside a `data-slot="hero-actions"` row; the icon carries the view
      transition name when `morph`; no axe violations in either scheme.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.**
- [x] **Step 4: run to verify they pass**, story (an app with screenshots, an app with only an icon, a source with a
      header image, a source with nothing, a sensitive app, a beta), commit — `feat(web): add the product hero`

### Task 12: `share-button`

**Files:**

- Create: `apps/web/components/storefront/share-button.tsx`, `apps/web/stories/storefront/share-button.stories.tsx`
- Test: `apps/web/__tests__/components/storefront/share-button.test.tsx`

- [x] **Step 1: write the failing tests.** Calls `navigator.share` with the title and URL where it exists; falls back to
      the clipboard through `useShare` from `hooks/use-share.ts` and announces the copied label in a live region; the
      label is visually hidden below `lg` and the button keeps its accessible name; no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement** on `Button` `variant='glass'` inside a hero and `outline` elsewhere (a `tone` prop).
- [x] **Step 4: run to verify they pass**, story, commit — `feat(web): add the share button`

### Task 13: `app-row` and `app-icon` reworked

**Files:**

- Modify: `apps/web/components/storefront/app-row.tsx`, `apps/web/components/storefront/app-icon.tsx`, their stories
- Test: `apps/web/__tests__/components/storefront/app-row.test.tsx`, `app-icon.test.tsx`

- [x] **Step 1: write the failing tests.** The icon is `rounded-icon` at every size and gains `size` values `hero`
      (`size-32 lg:size-48`) and `tile` (`size-16`); the row renders a `Beta` badge from `betaLabel` when the listing is
      a beta and nothing otherwise; a `rank` renders as `tabular-nums` text before the icon; the pill is
      `buttonVariants({ variant: 'pill', size: 'sm' })`; the name is `text-base font-semibold`; on the phone the row is
      `bg-card rounded-2xl`, from `lg` it is bare (asserted through the classes, since the ground is the contract).
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement**, keeping every existing assertion green.
- [x] **Step 4: run to verify they pass**, stories (a beta, a ranked row, the list, the grid), commit —
      `feat(web): the     app row becomes the small lockup`

### Task 14: `lockup-columns`

**Files:**

- Create: `apps/web/components/storefront/lockup-columns.tsx`, its story
- Test: `apps/web/__tests__/components/storefront/lockup-columns.test.tsx`

- [x] **Step 1: write the failing tests.** Fifteen listings become five columns of three inside a `shelf` with the given
      label; each column is `snap-start` and `w-11/12 sm:w-80`; `ranked` numbers the rows one to fifteen across columns;
      a column with fewer than three rows still renders; each row links to `hrefFor(bundleId)`; no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement** on `Shelf`; the column is `grid grid-rows-3 gap-y-2 lg:gap-y-4`.
- [x] **Step 4: run to verify they pass**, story, commit — `feat(web): add lockup columns, the Top Free shelf`

### Task 15: `chart-card`, and `source-card` reworked

**Files:**

- Create: `apps/web/components/storefront/chart-card.tsx`, its story
- Modify: `apps/web/components/storefront/source-card.tsx`, its story
- Test: `chart-card.test.tsx`, `source-card.test.tsx`

- [x] **Step 1: write the failing tests.** `chart-card` is a `Card` that is a link, with an optional rank in the corner,
      a centred icon slot, a name line clamped to two lines, a second line, and a View pill that is a `span`;
      `source-card` renders as a `chart-card` with the round icon, the name, the app count, the trust badge and the
      health dot, keeps `data-trust` and `data-health`, and its flags as badges; no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** The card is `p-4 gap-3 items-center text-center rounded-3xl shadow-sm dark:shadow-none`
      with `hover:shadow-md`.
- [x] **Step 4: run to verify they pass**, stories (a grid of five with ranks, sources with every trust level), commit —
      `feat(web): add the chart card and make the source card one`

### Task 16: `feature-card` reworked

**Files:**

- Modify: `apps/web/components/storefront/feature-card.tsx`, its story
- Test: `feature-card.test.tsx`

- [x] **Step 1: write the failing tests.** The eyebrow renders as a tab in the top-left corner; the art is the first
      screenshot with `sizes`; without a screenshot the card's ground is the tint pair from the listing's `tint` and the
      icon sits centred at `hero` size; the bottom lockup is `bg-black/15 backdrop-blur-xl` with the icon at `tile` size
      and a View pill in `glass`; the card is `aspect-3/4 rounded-3xl`; sensitive art is inside `Sensitive`; no axe
      violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement**, with `Listing` gaining nothing: the tint arrives as a prop from the page, which read it.
- [x] **Step 4: run to verify they pass**, story, commit — `feat(web): the feature card becomes the Today card`

### Task 17: `news-card` reworked

**Files:**

- Modify: `apps/web/components/storefront/news-card.tsx`, its story
- Test: `news-card.test.tsx`

- [x] **Step 1: write the failing tests.** The ground is the tint pair from `item.tint` and the key colour without one;
      the image is `aspect-3/2` above the words; the date is the eyebrow; an `app` prop renders an `app-row` beneath the
      card, outside the link; no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** `NewsItemView` gains `tint`.
- [x] **Step 4: run to verify they pass**, story, commit — `feat(web): the news card carries the publisher's colour`

### Task 18: `section-header` reworked

**Files:**

- Modify: `apps/web/components/storefront/section-header.tsx`, its story
- Test: `section-header.test.tsx`

- [x] **Step 1: write the failing tests.** Below `lg` the title is static and the link says the caller's words on the
      right; from `lg` the title itself is the link and a chevron follows it, and there is no second link; the
      accessible name of the link names the section either way; an optional lede renders under the title; heading level
      is the caller's.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement** as two renderings switched by `hidden lg:inline-flex` and `lg:hidden`, so no JavaScript
      decides and the server output is right at every width.
- [x] **Step 4: run to verify they pass**, story, commit — `feat(web): the section title takes the chevron`

### Task 19: `ribbon` and `screenshots` reworked

**Files:**

- Modify: `apps/web/components/storefront/ribbon.tsx`, `apps/web/components/storefront/screenshots.tsx`, their stories
- Test: `ribbon.test.tsx`, `screenshots.test.tsx`

- [x] **Step 1: write the failing tests.** Ribbon items are `min-w-24` with §19.2's label, value and sub roles and an
      `onTint` prop that swaps the muted foreground for `text-tint-foreground/70`; screenshots are `w-36 lg:w-64` with
      `rounded-xl lg:rounded-2xl`, a device line under the strip names iPhone and iPad from `deviceLabels`, and the tabs
      stay when both devices are present.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.**
- [x] **Step 4: run to verify they pass**, stories, commit —
      `feat(web): size the ribbon and the screenshots to the App     Store`

### Task 20: `info-grid`

**Files:**

- Create: `apps/web/components/storefront/info-grid.tsx`, its story
- Test: `info-grid.test.tsx`

- [x] **Step 1: write the failing tests.** A `dl` of the given entries; below `lg` an inset grouped list on `bg-card`
      with hairlines between rows; from `lg` a two-column grid, three at `xl`; a value with `href` is a link; a value
      marked `numeric` is `tabular-nums`; no axe violations (`definition-list` in particular).
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.**
- [x] **Step 4: run to verify they pass**, story, commit — `feat(web): add the Information grid`

### Task 21: `whats-new`

**Files:**

- Create: `apps/web/components/storefront/whats-new.tsx`, its story
- Test: `whats-new.test.tsx`

- [x] **Step 1: write the failing tests.** Renders the notes through `text` clamped at three lines with the caller's
      more label; the version and the formatted date sit in a `data-slot="whats-new-meta"` column; without notes it says
      the caller's "no notes" words rather than nothing; the history link is the section header's link.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.**
- [x] **Step 4: run to verify they pass**, story, commit — `feat(web): add What's New`

### Task 22: `pagination`

**Files:**

- Create: `apps/web/components/storefront/pagination.tsx`, its story
- Test: `pagination.test.tsx`

- [x] **Step 1: write the failing tests.** Previous and next are links carrying `?page=`, `aria-disabled` and no `href`
      at either end; the count reads the caller's words; `aria-current="page"` on the current number where numbers are
      shown; no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement** on `ButtonGroup` and `buttonVariants({ variant: 'outline', size: 'sm' })`.
- [x] **Step 4: run to verify they pass**, story, commit — `feat(web): add pagination for the directory`

### Task 23: the sidebar reworked

**Files:**

- Modify: `apps/web/components/storefront/sidebar.tsx`, its story, `apps/web/modules/hub/chrome.tsx`,
  `apps/web/modules/storefront/chrome.tsx`, `apps/web/modules/hub/categories.ts` (the eight categories with their
  Hugeicons)
- Test: `sidebar.test.tsx`, `modules/hub/chrome.test.tsx`

- [x] **Step 1: write the failing tests.** A search form under the lockup with the caller's label and placeholder,
      submitting to `searchHref` with `q`; an optional Categories group renders one link per entry with its icon and
      `aria-current` when current; the hub chrome passes the eight categories into `/apps?category=`; the storefront
      chrome passes the search to `/sources/<slug>/apps`; no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** The form is a client island of a dozen lines using `useRouter` from `@/i18n/navigation`, so
      the locale prefix is right; `InputGroup` with the search icon.
- [x] **Step 4: run to verify they pass**, story, commit — `feat(web): the sidebar gains search and categories`

### Task 24: `available-from` reworked

**Files:**

- Modify: `apps/web/components/storefront/available-from.tsx`, its story
- Test: `available-from.test.tsx`

- [x] **Step 1: write the failing tests.** Each carrier row shows the source's icon at `size-10`, the name, the
      recommended badge on the canonical one, the version and the health dot, and a Get pill that opens the install
      sheet for that carrier's `feedUrl` (through `InstallActions` given the carrier); the row's name is a link to the
      carrier's app page; no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.**
- [x] **Step 4: run to verify they pass**, story, commit — `feat(web): available-from installs from each carrier`

### Task 25: the components sweep

- [x] **Step 1:** `pnpm --filter @altshelf/web test:stories` green in both schemes; `story-coverage.test.ts` green.
- [x] **Step 2:** `DESIGN.md`'s Components table gains a row per new component and updates the reworked ones;
      `design-document.test.ts` green.
- [x] **Step 3:** `pnpm check`, `pnpm test`, `pnpm exec knip`, commit —
      `docs(web): account for the App Store components     in DESIGN.md`

---

# Phase D — the pages

Every task: the failing page test first (`helpers/hub.ts` or `helpers/catalog.ts` stubbing the seam, axe in both
schemes), then the page, then the loading state that holds the layout, then the words in both catalogues.

### Task 26: home

**Files:**

- Modify: `apps/web/app/[locale]/(hub)/page.tsx`, `apps/web/messages/en-GB.json`, `apps/web/messages/de.json`
- Create: `apps/web/app/[locale]/(hub)/loading.tsx`
- Test: `apps/web/__tests__/app/home.test.tsx`

- [x] **Step 1: write the failing tests.** In §19.7's order: the featured shelf as feature cards to canonical pages;
      "New and updated" as lockup columns; "Carried by the most sources" ranked; "Top sources" as chart cards to source
      pages; a category shelf per category the hub answers, titled in the category's words and linking to
      `/apps?category=`; "Latest news" as news cards with the source byline; the category chips; the numbers ribbon with
      three facts and "Updated _n_ ago" through `format.relativeTime`; an empty catalogue shows one empty state and no
      shelf; the nav bar title is "AltShelf"; no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** The page stays a static shell; everything under the title streams inside one `Suspense`
      with a skeleton matching §19.3.
- [x] **Step 4: run to verify they pass**, commit — `feat(web): the home is a front`

### Task 27: browse

**Files:**

- Modify: `apps/web/app/[locale]/(hub)/apps/page.tsx`, `apps/web/modules/hub/browse.tsx`,
  `apps/web/modules/hub/browse-results.tsx`, `apps/web/modules/hub/search-results.tsx`, the catalogues
- Create: `apps/web/app/[locale]/(hub)/apps/loading.tsx`
- Test: `apps/web/__tests__/app/apps/browse.test.tsx`

- [x] **Step 1: write the failing tests.** With no query the page lists the catalogue's rows in a lockup grid and the
      count reads "_n_ apps"; the search field is the title's trailing control; the island fetches when the query is
      cleared rather than showing nothing; a query that matches nothing shows "Nothing matched" with the chips; the sort
      is newest first when the query is empty and relevance otherwise; no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** The `hasQuery` guard goes; the results grid is
      `sm:grid-cols-2 lg:grid-cols-3     2xl:grid-cols-4` from `lg` and grouped rows below.
- [x] **Step 4: run to verify they pass**, commit — `feat(web): the Apps tab is never empty`

### Task 28: the canonical app page, and version history

**Files:**

- Modify: `apps/web/app/[locale]/(hub)/apps/[bundleId]/page.tsx`, `.../versions/page.tsx`, `.../loading.tsx`,
  `apps/web/modules/storefront/app-detail.tsx` (shared by both app pages: takes the hero's actions and the more-from
  listings as props), `apps/web/modules/storefront/version-list.tsx`, the catalogues
- Test: `apps/web/__tests__/app/apps/canonical.test.tsx`, `versions.test.tsx`

- [x] **Step 1: write the failing tests.** §19.7's order by heading: the hero with the name as `h1`, the meta line "Free
      · _clients_ · _n_ sources" and a Beta badge for a beta, Get opening the recommended carrier's install sheet,
      Share; the ribbon; screenshots; the description with `lang`; What's New with the version history link; Available
      from; privacy; Information with developer, size, category, compatibility, version and date, available on,
      recommended source; More from _source_ with six rows excluding the app itself; the report link. The version
      history page: the title, the app's row as lede, grouped rows with the footnote line. No axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.**
- [x] **Step 4: run to verify they pass**, commit — `feat(web): the app page is the product page`

### Task 29: the sources directory

**Files:**

- Modify: `apps/web/app/[locale]/(hub)/sources/page.tsx`, the catalogues
- Create: `apps/web/app/[locale]/(hub)/sources/loading.tsx`
- Test: `apps/web/__tests__/app/sources/directory.test.tsx`

- [x] **Step 1: write the failing tests.** The title with the lede and the Submit link; a trust filter bound to
      `?trust=` with All first; the count; a chart-card grid in the directory's order; pagination with the right
      `?page=` links and `?trust=` preserved; page two reads the second page; an empty directory shows the empty state;
      no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** `searchParams` is read inside the `Suspense` boundary as browse does, so the shell stays
      static.
- [x] **Step 4: run to verify they pass**, commit — `feat(web): the directory is Top Charts`

### Task 30: the source's home

**Files:**

- Modify: `apps/web/app/[locale]/(hub)/sources/[slug]/page.tsx`, `apps/web/modules/storefront/source-header.tsx`
  (becomes the source hero: builds the ribbon's five facts and the tint), `.../loading.tsx`, the catalogues
- Test: `apps/web/__tests__/app/sources/source.test.tsx`

- [x] **Step 1: write the failing tests.** The hero with the header image or icon, the name as `h1`, the trust badge and
      health dot in the meta, Add to AltStore, Share, the ribbon of apps, PAL, sideload, news and updated with
      zero-valued facts omitted; the store switch under the hero below `lg` only; the feed chip; notices; Featured in
      the publisher's order, else the first six with screenshots, omitted when none; News when the source has any; Apps
      as a lockup grid of twelve with See all; About in a two-column grid when there is a description or a website; the
      report link; an empty source shows the hero and "No apps yet"; no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.**
- [x] **Step 4: run to verify they pass**, commit — `feat(web): the source page is a storefront front`

### Task 31: the source's apps

**Files:**

- Modify: `apps/web/app/[locale]/(hub)/sources/[slug]/apps/page.tsx`, `apps/web/modules/storefront/app-list.tsx`
  (becomes the filtered grid with a client search field bound to `?q=`), the catalogues
- Test: `apps/web/__tests__/app/sources/apps.test.tsx`

- [x] **Step 1: write the failing tests.** The title with the search field as its trailing control; every listing in a
      lockup grid; typing narrows by name, subtitle and developer without a request and the count announces; a query
      matching nothing shows "Nothing matched"; the store switch still hides rows; no axe violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** The filter is `data-name` matching in a client island over server-rendered rows, so the
      list is in the HTML and works without JavaScript.
- [x] **Step 4: run to verify they pass**, commit — `feat(web): the source's apps list searches in place`

### Task 32: the source's app page and its version history

**Files:**

- Modify: `apps/web/app/[locale]/(hub)/sources/[slug]/apps/[bundleId]/page.tsx`, `.../versions/page.tsx`,
  `apps/web/modules/storefront/app-detail.tsx`, the catalogues
- Test: `apps/web/__tests__/app/sources/app.test.tsx`, `versions.test.tsx`

- [x] **Step 1: write the failing tests.** As Task 28 with Get installing from this source, no Available from, More from
      this source from its other listings, and the nav bar tinted with a back link to the source's apps.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement** through the shared `AppDetailView`.
- [x] **Step 4: run to verify they pass**, commit — `feat(web): the source's app page matches the canonical one`

### Task 33: the news pages

**Files:**

- Modify: `apps/web/app/[locale]/(hub)/news/page.tsx`, `.../sources/[slug]/news/page.tsx`,
  `apps/web/modules/storefront/news-list.tsx`, the catalogues
- Create: `apps/web/app/[locale]/(hub)/news/loading.tsx`
- Test: `apps/web/__tests__/app/news.test.tsx`, `sources/news.test.tsx`

- [x] **Step 1: write the failing tests.** The title with the lede; a grid of news cards with the item's tint; the app's
      row beneath an item that names one the page can resolve; the source byline on the hub; the empty states; no axe
      violations.
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.** The hub resolves the item's app through the shelves it already read rather than a per-item
      read; the source page resolves it from its listings.
- [x] **Step 4: run to verify they pass**, commit — `feat(web): news cards carry the publisher's colour and the app`

### Task 34: about, submit, and every loading and error state

**Files:**

- Modify: `apps/web/app/[locale]/(hub)/about/page.tsx`, `.../submit/page.tsx` (`page-title`), every `loading.tsx` in the
  tree (hero, ribbon, shelf and grid skeletons matching §19.3)
- Create: `apps/web/app/[locale]/(hub)/error.tsx` (the hub's boundary, modelled on the storefront's)
- Test: `apps/web/__tests__/app/about.test.tsx`, `apps/web/__tests__/app/loading.test.tsx` (every loading file renders
  without a provider and holds a hero-shaped or grid-shaped skeleton by `data-slot`)

- [x] **Step 1: write the failing tests.**
- [x] **Step 2: run to verify they fail.**
- [x] **Step 3: implement.**
- [x] **Step 4: run to verify they pass**, commit — `feat(web): every page holds its layout while it loads`

### Task 35: the catalogues

**Files:**

- Modify: `apps/web/messages/en-GB.json`, `apps/web/messages/de.json`
- Test: `apps/web/__tests__/conventions/localisation.test.ts` (already asserts every key is read and both catalogues
  agree)

- [x] **Step 1:** run the localisation test; every key the pages added exists in both files, none is unread, and the
      German is real German rather than a copy.
- [x] **Step 2:** commit — `feat(web): word the App Store layout in both catalogues`

### Task 36: the end-to-end assertions

**Files:**

- Modify: `apps/web/__e2e-tests__/storefront.spec.ts` (headings per §19.7; §19.10's assertions), `browse.spec.ts` (rows
  with no query), `apps/web/__e2e-tests__/support/*` where the seed needs a beta, a tint, screenshots and a header

- [x] **Step 1: write the assertions.** On the app page the hero's `h1`, the ribbon, and the section headings in §19.7's
      order; on the home the featured shelf and at least three shelves; on `/apps` rows without a query; on `/sources`
      the filter narrowing and page two; the store switch and the notice flows unchanged; `layout.spec.ts` untouched.
- [x] **Step 2:** `DATABASE_URL=… ALTSHELF_DB_DRIVER=local VERCEL='' pnpm turbo run build --filter=@altshelf/web` then
      `pnpm e2e` on Chromium and WebKit, per `CONTRIBUTING.md`.
- [x] **Step 3:** commit — `test(web): assert the App Store anatomy end to end`

---

# Phase E — the review and the gate

### Task 37: the capture

**Files:**

- Create: `apps/web/scripts/capture-pages.ts` — every page in §19.7 at 390, 834 and 1440 px in both schemes, from a
  local build over the end-to-end database, into a directory given as an argument; never committed output

- [x] **Step 1:** run it; look at every capture beside the App Store's from 2026-09-04 at the same width and scheme.
- [x] **Step 2:** write the findings into this task as a numbered list — what differs, whether it is the scale doing its
      job (§0 Fidelity) or a defect — and fix every defect as its own commit under `fix(web):`.

- [x] **Step 3:** run the capture again and confirm the list is closed. Tick milestone 4's Task 39 step 1 with a note
      pointing here: this is the review it was owed. Captured again after the five fixes at the same widths and schemes:
      the front’s lockups carry their line, the Featured cards their colour, the source hero its ribbon row, the app
      ribbon its six facts, and the browse rows their line. The list is closed.

**Findings, 2026-09-04.** Every page in §19.7 captured at 390, 834 and 1440 px in both schemes from a local build over
the end-to-end catalogue, and looked at beside the App Store captures of the same day at the same width and scheme. Five
defects, all fixed; six differences that are the scale doing its job.

Defects:

1. A source’s Featured card sat on the key colour while its screenshot had not loaded: the Today card set the tint only
   when it had no artwork. Fixed in `04807d0` — the tint is the ground whether or not there is a screenshot.
2. The app ribbon carried eight facts, one “Installs with” per client, and read as a table; §19.7 fixes six. Fixed in
   `5a791cf` — version, size, requires, updated, developer, category; the clients stay under Information.
3. At 1440 the source hero’s ribbon sat beside the words, wrapping the subtitle and stacking Add and Share: the width
   cap on the flex item shrank its basis. Fixed in `4792f87` — the cap sits inside the row.
4. The front’s lockups had no line under the name and its Featured cards no artwork, because the catalogue row carried
   only the name. Fixed in `ea26748` and `8131139` — the row carries the canonical listing’s subtitle, developer and
   screenshots, the search vector covers subtitle and developer, and the featured shelf reads the row alone.
5. Browse rows had no line under the name, because the search endpoint published only the name. Fixed in `9d9e266` — the
   published listing carries subtitle, developer, beta and tint; the route and the browse page’s cache seed share one
   mapper.

The scale doing its job:

1. Top sources and the directory show one card: the end-to-end catalogue has one source. The grid is the layout; a
   populated catalogue fills it.
2. “Carried by the most sources” ranks tie at one source each; the order is the seam’s and the numbers are the App
   Store’s device.
3. The screenshot frames show their alt text: the seed’s artwork addresses do not resolve. On a real feed they load; the
   frame, the corner and the device line are what the capture checks.
4. No ratings, ages or prices: AltShelf has none (§19.1), so the ribbon and Information say what a feed says.
5. Apple’s Top Charts is a ranked lockup list; ours is the chart card §19.6 fixes for sources, because a source is
   judged on trust and health, which a lockup has no room for.
6. The tab bar appears mid-page in a full-page capture because it is fixed; in the viewport it sits at the bottom, as
   every phone capture at the fold shows.

### Task 38: the budgets

- [x] **Step 1:** `pnpm size-limit` — the shell stays under §7.10's 500 KB; the new client islands (the sidebar search,
      the share button, the source apps filter) are measured and written into §7.10's cell with the date.
- [x] **Step 2:** `pnpm lighthouse` against the preview once the pull request is open; `color-contrast` and
      `target-size` clean on every page. Run on 2026-09-04 against the local build first: assertions green,
      accessibility 100 on all four pages, `color-contrast` and `target-size` clean, performance 92–95. The preview run
      is the Lighthouse workflow on the pull request.
- [x] **Step 3:** `pnpm exec knip`, `pnpm ui:drift` (no primitive changed, so nothing new in the ledger). knip is clean
      once the capture script is a package script. `pnpm ui:diff` is interactive and was not run; the one primitive that
      changed is the button, whose variants `docs/ui-drift/button.md` already records. The preview run (pull request
      #14) found four more things the seed could not: a saturated feed red whose tint pair passed 4.5:1 unmapped and
      failed once the browser clipped it (fixed in `@altshelf/core`’s `contrast`), section-header and copy-chip names
      that omitted their visible words, Information links at 4.33:1 on the card ground, and fifty raw feed icons
      weighing five megabytes on the Apps tab. The last is mitigated — unoptimisable icons load only near the viewport
      and the first page is twenty-four rows — and the durable fix, an icon resizer for the hosts the fifty-entry
      allowlist cannot cover, is owed to milestone 7 with the image health work.

### Task 39: close the milestone

- [x] **Step 1:** `pnpm check`, `pnpm test`, `pnpm e2e`, `pnpm build`, `pnpm exec knip`, `pnpm size-limit`
- [x] **Step 2:** `git log -p origin/main..HEAD | grep -nE '/Users/|/home/'` returns nothing.
- [x] **Step 3:** `pnpm plan:status` and commit the tracker.
- [x] **Step 4: open the pull request** — `feat(web): milestone 4b — the App Store layout`, carrying the capture
      findings from Task 37 and the budget numbers from Task 38. Squash-merge when CI is truly green. Pull request #14,
      opened 2026-09-04. Its preview run found eight more things the seed could not, each fixed as its own commit and
      listed in the pull request; the last two were the front’s blocking time (hydration: a tooltip island per health
      dot and the always-mounted settings sheet) and a WebKit runner typing before the search field had hydrated.

### Task 40: the second review pass — 2026-09-05

The maintainer compared the merged layout against `apps.apple.com` and listed eleven things that were not it, with the
instruction to audit everything else and iterate visually at the three widths until it reads as Apple's own. Every item
is a test first and a component after, and the pass was checked as captures of every page at 390, 834 and 1440 in both
schemes against fresh captures of `apps.apple.com` made the same morning.

- [x] **Step 1: the shelf shows whole cards.** `apps.apple.com` fits five chart cards, three Today cards and four lockup
      columns across its column and clips the next hard at the column's edge; ours faded them under a mask, cut cards at
      any width, and put the arrows over the first card. `globals.css` gains `shelf-cols-*` and `shelf-gap-*` — the
      column's width less the gaps, divided by how many fit, a ratio for the phone's one-and-a-bit — and the strip is a
      grid on them with no mask, clipped at the column from `lg`, bleeding under the gutter to the screen's edge below
      it as every iOS shelf does, with the gap the gutter's width there so the next card starts at the edge and not a
      sliver before it. The arrows sit in the gutter. `stylesheet.test.ts` names the two utilities as the only ones
      allowed.
- [x] **Step 2: rows stay in their columns.** A grid track sizes to its item's minimum and a truncated line's minimum is
      the whole line: a long subtitle widened a shelf column and ran under the next, and on the Apps tab the rows ran
      past a phone's edge on production. `min-w-0` on the row and on the browse list's items. From `lg` the row has no
      hover ground, as `apps.apple.com`'s lockups have none; the pill answers the pointer.
- [x] **Step 3: the sidebar.** Rows are `rounded-lg`, as `apps.apple.com`'s are, not the registry's pill. The store
      switch is a labelled group of rows with a glyph each — every layer, a marketplace, a computer, a phone — the way
      the App Store lists iPhone, iPad and Mac with a device glyph beside each (`modules/shell/store-icons.ts`).
- [x] **Step 4: the hub stays the hub inside a source.** A developer page on the App Store never replaces the App
      Store's sidebar. `StorefrontChrome` keeps AltShelf's lockup and four sections with Sources current, lists the
      source's own pages as a group named for it, gives the tab bar the hub's destinations, and puts a back control on
      the phone's nav bar — to the directory from a source's front.
- [x] **Step 5: notices under the hero.** The app page's notices sat above the hero; they sit under it inside the page
      as the App Store's own do, with a glyph.
- [x] **Step 6: one segmented control.** The toggle group's zero spacing rounded the first and last segment at 3xl
      inside a `rounded-lg` tray; every segment is `rounded-md` now, and the tray scrolls on a phone rather than
      squeezing five trust levels into one word.
- [x] **Step 7: the story card is one shape.** A news card with artwork stood twice as tall as one without; the card is
      4:5 whatever is in it, the artwork across its top and the words at its foot.
- [x] **Step 8: the category grid.** The home's chips become the App Store's category tiles — `category-tile`, the
      category's colour through the tint pair, its glyph in the corner, its name at the foot, five across on a desktop —
      and the browse page's chips become separate pills with a glyph each, as the row across the top of the App Store's
      Apps page.
- [x] **Step 9: the flagged-artwork control is a glyph.** "Show this artwork" laid across a 56-pixel icon read as a
      stray line of text on every flagged row; the control is a glyph with its name read out, and shows the words only
      where a hero or a feature card has room.
- [x] **Step 10: no broken-image glyph.** Chrome draws one over a decorative image that fails; the image's own
      `::before` and `::after`, which render only while it is broken, paint the tile and the initial over it.
- [x] **Step 11: submitting a source.** A plus pill beside the directory's title at the right edge, and a row at the
      foot of the directory for the reader who scrolled the whole list looking; `page-title`'s trailing slot sits at the
      right edge from `lg`.
- [x] **Step 12: the phone's settings sheet.** Laid out as iOS Settings, each choice under its own small label, and
      carrying the store switch, which a hub page had no way to reach on a phone.
- [x] **Step 13: the rest of the audit.** A Today card whose app is filed under Other says Featured, not Other. The
      source hero says Online in words at every size. The ribbon bleeds under the gutter on a phone as a shelf does.
      `DESIGN.md`'s Layout and Components sections and spec §19.3 say what the code now does.

### Task 41: the third review pass — 2026-09-05

The maintainer looked at the second pass and said it was "not 100% … no way near pixel perfect", and asked for an audit
of everything against `apps.apple.com` at the three widths in both schemes, iterated visually until it reads as Apple's
own. The pass measured the App Store in the browser first — sidebar rows, the page title, lockups, chart cards, Today
cards, the app header, the ribbon, the screenshot strip — and captured every page of AltShelf against a copy of the
production catalogue before and after. Every step is a test first and a component after.

- [x] **Step 1: the pill says what it does.** Every row pill that opens a page said Get, and on the App Store a pill
      that says Get installs. Rows, lockup columns and the "more from" grid say View; Get stays on the hero and on the
      Available-from rows, where the press is the deep link. The `pill` and `tint` variants keep iOS's capitals on a
      phone and drop them from `lg`, as `apps.apple.com` sets the same pill in sentence case.
- [x] **Step 2: the sidebar row.** `apps.apple.com`'s row measures 207 × 30 with a 6px radius; ours was 36 and 10. Every
      row — sections, a source's group, categories and the store switch — is `h-8 rounded-md`.
- [x] **Step 3: the page title sits at the top.** The App Store's title has 11px above it and its first shelf 18px
      below; ours had 40 and 32. Every titled hub page is `lg:pt-3` over the title and `lg:pt-4` under it.
- [x] **Step 4: the chart card.** 192px square, radius 24, padding 24, the rank at 15px twelve pixels into the corner, a
      57px icon straight under the padding. Ours carried a 64px icon, an 18px rank, an extra step of padding above the
      icon and `gap-3` between four blocks, and stood half again as tall. `p-4 gap-2`, `size-14`,
      `text-sm top-3 left-3`.
- [x] **Step 5: the Today card.** Radius 17 on the App Store, so `rounded-2xl` (18) rather than `rounded-3xl` (22), on
      the story card too so a shelf of each reads as one family. The lockup on the material is the App Store's size — a
      40px icon, the name at `text-sm`, the line at `text-xs` — where ours was a size up on each.
- [x] **Step 6: the lockup grid.** Rows 24px apart from `lg`, as `apps.apple.com`'s grid, and the second line at 12px
      there; the phone keeps iOS's 13 and its grouped cards.
- [x] **Step 7: the screenshot strip.** The App Store sizes every shot in a strip to one height and lets a landscape
      shot be wider; sized by width, a landscape shot became a short tile beside tall ones. `h-78` on a phone, `h-136`
      from `lg`, `w-auto`.
- [x] **Step 8: the hero centres its words** in the band from `lg`, as the App Store centres an app's lockup in its
      286px header rather than pinning it to the top.
- [x] **Step 9: the feed chip is a chip.** It was `w-full` and read as a grey bar across the column.
- [x] **Step 10: the ribbon's date.** "5 September 2026" as one value filled a phone's ribbon and was cut mid-word at
      the column's edge; it is "5 Sept" with the year as the sub line, as the App Store's own ribbon keeps a value to a
      word or two.
- [x] **Step 11: the category chip** is the App Store's — a white pill lifted by a shadow, the secondary fill in dark,
      never a border.
- [x] **Step 12: dark grounds are teal, not mint.** The tint pair followed the inverted key pill in dark, so a hero, a
      story card or a category tile with no publisher colour was mint under black words, which the App Store never
      paints. The light pair is the dark pair too; white on the deep teal reaches 4.85.
- [x] **Step 13: fields are 16px only under a finger.** The iOS zoom guard applied to every field on every device, and
      the sidebar's search read a third larger than `apps.apple.com`'s. It is scoped to `(pointer: coarse)`.
- [x] **Step 14: the monogram sits on the tint.** A source or an app with no icon drew a muted disc with a 16px letter
      on the hero, which read as a broken image at 192px. At hero size the mark is a monogram on a translucent white
      over the colour, the letter at `text-4xl` and `lg:text-5xl`, as the nearest thing the App Store draws.
- [x] **Step 15: the Today card's tab is the card's colour.** `apps.apple.com` paints the corner tab in the card's own
      tint, solid, at 13px bold; ours was black at a quarter over a blur. The tab takes the tint pair the ground has.
- [x] **Step 16: the sidebar's glyphs are heavier.** `apps.apple.com`'s are filled; Hugeicons' free set is stroked, and
      the heavier stroke is the nearest it gets. Every row in the sidebar draws at the same weight.
- [x] **Step 17: About lights nothing.** The page marked Home current, so a reader on About was told they were somewhere
      else; `HubChrome` takes no section there, as `apps.apple.com` lights nothing on a page outside its sections.
- [x] **Step 19: a source's apps come sixty at a time.** The largest source carries 1,440 apps, and the page that
      rendered every one ran to 135,000 pixels on a phone; the App Store never lists more than a screen or two without
      paging. The list pages at sixty through `?page`, as the directory does, the search still reads every row, and a
      new query starts from its first page.
- [x] **Step 20: the source card's status is one line.** From `lg` the health dot spelt out "Online" beside the trust
      badge and the status wrapped under a card that apps.apple.com draws with one sub line. The card keeps the dot
      alone, with its words for a reader, so the status is one line and the flags are their own; the hero still says the
      words.
- [x] **Step 21: no ring on an app's hero icon.** apps.apple.com draws the app's icon on its header with a shadow and
      nothing else; ours wore a white ring. The ring stays on a source's round mark, which has no edge of its own.
- [x] **Step 22: the pill is Apple's, in AltStore's teal.** Every App Store pill — iOS, Mac, web — is the key colour as
      words on a tint of itself, never filled; ours was a solid block of teal on every row of every page. The `pill`
      variant is `bg-primary/10 text-primary`, deepening a step on hover. The site's teal reached 4.25 on that tint, so
      the light key colour sits two steps darker in lightness (`oklch(0.52 …)`, #00787c, where the site's is 0.54,
      #0f7e82), which the eye does not tell apart and which reaches 4.59; `token-contrast.test.ts` holds the pair to AA
      in both schemes, and ADR 0031 carries the note.
- [x] **Step 23: the phone's rows are the App Store's, not AltStore's.** Decision 9 said the grouped grey card was what
      the iOS App Store does; it is not — the iOS store lists apps flat, with a hairline under the words that starts at
      the words. Every row below `lg` is flat with that inset hairline, the icon is 64px at every size as both stores
      draw it, and Available-from and Information lose their inset cards the same way.
- [x] **Step 24: chart cards are white, lifted by a shadow.** apps.apple.com's chart card is white on the white page
      under a 3px, 9px-blur shadow; ours sat on the grouped grey. `bg-background shadow-md`, the card surface in dark.
- [x] **Step 25: the sidebar's search is apps.apple.com's field**: white, a hairline border, rounded at 8, not the grey
      filled pill.
- [x] **Step 26: cards react as Apple's do.** Nothing lifts under the pointer — apps.apple.com changes the cursor and
      nothing else — and a Today card or a chart card scales down under a press, as iOS's do.
- [x] **Step 27: the home leads with the Apps tab's hero.** `apps.apple.com`'s Apps page opens with one card the width
      of the column — 1054 × 488 at 1440, radius 17, the eyebrow as small capitals over a 34px title, the app's lockup
      at 64px — paged by dots in its corner and by the arrows; ours opened with three small posters. `shelf` gains
      `dots`, one per card, following the scroll and paging on press; `feature-card` gains `layout="hero"`; the front's
      Featured shelf is one hero at a time at every size, and the source page keeps its Today cards.
- [x] **Step 18: the captures.** Every page at 390, 834 and 1440 in both schemes, from a production build, against the
      App Store's own captured the same day, looked at before and after; `DESIGN.md` and spec §19.2–19.3 say what the
      code now does.

---

## Milestone acceptance

From §16 row 4's addition and §19.10. All must hold before the milestone is closed.

1. **Every page in §19.7 renders its sections in that order at the three sizes in both schemes**, captured in Task 37
   and asserted in `storefront.spec.ts`.
2. **The Apps tab is never empty**, the home has a featured shelf and at least three others, the directory filters and
   pages.
3. **Every component has a story at the three sizes in both schemes with no axe violations**; every page passes axe.
4. **The token stylesheet declares ADR 0040's three names and nothing else new**, and `DESIGN.md`'s twelve sections are
   complete — no section says another milestone owns it.
5. **The budgets in §7.10 hold**, and the Lighthouse accessibility category is 1.0 on every page.

## Deferred out of this milestone

| Deferred                                          | Against     | Why                                                                                                                                                                                                                |
| ------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ratings, reviews and age ratings                  | —           | Abandoned. No feed carries them and AltShelf collects nothing from visitors. The ribbon carries what a feed does say.                                                                                              |
| "You might also like" across sources              | Milestone 8 | A same-category shelf on the app page is one read and one section; it waits for launch-week numbers on whether readers cross sources from an app page at all.                                                      |
| Today stories with editorial copy                 | —           | Abandoned. AltShelf is not an editorial voice (ADR 0001); the feature card is a publisher's screenshot and words.                                                                                                  |
| The AltShelf wordmark in the hub's hero and title | Milestone 7 | §14's identity lands there; the home's large title stays the name in the system face until it does.                                                                                                                |
| Visual-regression baselines for the new pages     | Milestone 7 | §15 names Playwright `toHaveScreenshot`; milestone 7 changes the identity everywhere, so a baseline taken now is a baseline replaced in weeks. Task 37's capture is the record until then.                         |
| The store switch as the lockup's own menu         | Milestone 7 | `apps.apple.com` chooses a device from a menu on the lockup itself ("App Store for iPhone ▾"); the rows with glyphs are the same choice in the sidebar's list. The menu waits for the wordmark it would hang from. |
| The feed address as a row in About                | Milestone 7 | The chip under a source's hero is a full-width grey bar carrying a URL; the App Store puts such facts in Information. It moves when the source page's Information section lands with the identity work.            |
