# AltShelf Milestone 8 — launch

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> `pnpm plan:status` rewrites `docs/plans/PROGRESS.md` from those checkboxes; run it after every task.

**Status:** not started

**Goal:** deliver spec §16 milestone 8 — single-source mode and the "deploy your own" README section deferred by ADR
0038, the announcement post as the hub's first news item, the documentation finished, and then the part that is not code
at all: seven days of green workflows, a week of Speed Insights read, and no open P1.

**Architecture:** single-source mode is the seam milestone 4 built finally getting its second implementation. ADR 0038
deliberately left its shape open and flagged the blocker: a route group is invisible in a URL, so `(single)` and `(hub)`
cannot both own `/`. This plan dissolves that rather than solving it — there is no `(single)` group. The same routes
serve both modes; `ALTSHELF_MODE=single` swaps what `repository()` returns and `proxy.ts` rewrites `/` onto the one
source's storefront and refuses the hub-only paths. One build, one set of pages, one seam with two implementations,
which is exactly what `docs/patterns/data.md` said the seam was for.

**Tech Stack:** the existing seam and pages, `@altshelf/core/parse` behind `'use cache'` for the feed-backed
implementation, `proxy.ts` (added for locales in milestone 5), Vercel's Deploy Button, Vercel Speed Insights, GitHub
issue labels for the P1 gate.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md` §7.9 and ADR 0038 for the mode, §16 row 8 for the milestone, §13.4
for the archive that comes due here, §7.10 for the field data.
`docs/adr/0038-single-source-mode-is-deferred-past-launch.md` is the record this milestone closes.

## Phases

| Phase | Delivers                                                       | Branch                          |
| ----- | -------------------------------------------------------------- | ------------------------------- |
| A     | Single-source mode: the feed-backed seam and the proxy         | `feat/m8-phase-a-single-source` |
| B     | Deploy your own: the button, the README, the documentation set | `feat/m8-phase-b-deploy-own`    |
| C     | The announcement store and the launch post                     | `feat/m8-phase-c-announcement`  |
| D     | The launch gate: seven green days, field data, the archive     | `feat/m8-phase-d-launch`        |

---

## Decisions this plan takes

ADR 0038 says the shape "is deliberately not decided" and that the description in §7.9 "is not a specification of what
will be built". These are the decisions it deferred, taken now with the pages in front of us.

1. **There is no `(single)` route group.** The blocker ADR 0038 recorded was that two route groups cannot both own `/`.
   The resolution is not to try: single-source mode serves the same `/sources/[slug]` tree the hub does, with `/`
   rewritten onto it by the proxy. Nothing is duplicated, so nothing can drift.
2. **The mode is one deployment of this app, not a second app and not a scaffolder.** §7.9 lists three possibilities.
   One repository is one build either way, so a second app would be a second copy of every page to keep in step, and a
   scaffolder would be a third product. Two environment variables and a branch in the proxy is the whole feature.
3. **`data/single/*` implements `CatalogRepository` and nothing else.** `HubRepository` (milestone 5) has no
   implementation here and is never constructed: there is no hub in this mode. `hub()` throwing in single mode is
   correct, and a test asserts it, because the alternative is a page that renders an empty directory rather than 404ing.
4. **Hub announcements are committed Markdown, not database rows.** §16 asks for "the announcement post as the first hub
   news item" and nothing anywhere describes a hub news store. The catalogue's news is what publishers publish (M5
   Decision 3); the hub's own posts are content this repository owns, so they are files in it, reviewed the way every
   other change is.
5. **"No open P1 issues" needs a P1 label to exist.** Task 14 creates the label and the triage note in
   `CONTRIBUTING.md`, because an acceptance criterion nobody can evaluate is not one.

## Global Constraints

Every task's requirements implicitly include this section.

1. **No `index.*` file anywhere, and no barrel.**
2. **No `lucide-react`, no Radix, no `vaul`.**
3. **Dependency versions live in the catalog** and nowhere else.
4. **A workspace declares only what it imports.**
5. **Tests are not colocated.**
6. **vitest only. HTTP is mocked with MSW, never by replacing `fetch`.** Single-source mode fetches a feed, which makes
   this the second consumer of the fetching rules; it does not get a second fetcher.
7. **Conventional Commits**, scope from the enumerated list.
8. **A changeset is required if a task changes `@altshelf/core` or `@altshelf/cli`.** No task here is expected to; if
   one does, it adds one.
9. **Nothing technical appears on screen.**
10. **No absolute local path, home directory or machine name ever enters a commit.**
11. **Nothing is deferred silently.** This is the last milestone, so anything still undone at the end is either
    abandoned with a reason or written into a new plan document. There is no "later".
12. **The fetching rules of §12 are not optional and are not reimplemented.**

---

# Phase A — single-source mode

Lands as `feat(web): milestone 8 phase A — single-source mode`.

### Task 1: the mode

**Files:**

- Modify: `apps/web/env.ts`
- Create: `apps/web/lib/mode.ts`
- Test: `apps/web/__tests__/lib/mode.test.ts`

**Interfaces:**

- Produces:

```ts
export type Mode = { kind: 'hub' } | { kind: 'single'; sourceUrl: string }

/** Read once at boot from `ALTSHELF_MODE` and `ALTSHELF_SOURCE_URL`. */
export function mode(): Mode
```

- [ ] **Step 1: write the failing test.**

```ts
describe('the deployment mode', () => {
  it('is hub when nothing says otherwise', () => {
    expect(mode({})).toEqual({ kind: 'hub' })
  })

  it('is single when the mode and the URL are both set', () => {
    expect(mode({ ALTSHELF_MODE: 'single', ALTSHELF_SOURCE_URL: 'https://example.com/s.json' })).toEqual({
      kind: 'single',
      sourceUrl: 'https://example.com/s.json'
    })
  })

  it('refuses single mode with no source URL, at boot', () => {
    // A deploy that is missing this renders an empty site. Failing the boot is the honest outcome.
    expect(() => mode({ ALTSHELF_MODE: 'single' })).toThrow(/ALTSHELF_SOURCE_URL/)
  })

  it('refuses a source URL that is not HTTPS', () => {
    expect(() => mode({ ALTSHELF_MODE: 'single', ALTSHELF_SOURCE_URL: 'http://example.com/s.json' })).toThrow()
  })

  it('refuses a mode it does not know rather than falling back to hub', () => {
    expect(() => mode({ ALTSHELF_MODE: 'multi' })).toThrow()
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: implement**, adding both variables to `env.ts` as optional with the cross-field rule here.
- [ ] **Step 4: run to verify it passes**, commit — `feat(web): read the deployment mode`

### Task 2: the feed-backed repository

**Files:**

- Create: `apps/web/data/single/source.ts`, `apps/web/data/single/app.ts`, `apps/web/data/single/news.ts`,
  `apps/web/data/single/feed.ts`
- Modify: `apps/web/data/repository.ts`, `apps/web/data/hub.ts`
- Test: `apps/web/__tests__/data/single/repository.test.ts`

**Interfaces:**

- Consumes: `CatalogRepository` from `data/repository.ts` — the interface milestone 4 built and this is the second
  implementation of. `fetchFeed` from `@altshelf/indexer/fetcher`; `parse` from `@altshelf/core/parse`.
- Produces: nothing new. That is the point: `repository()` returns one of two objects and no page can tell which.

- [ ] **Step 1: write the failing test.**

```ts
describe('the single-source repository', () => {
  it('satisfies the same interface the database one does', async () => {
    // The seam's whole purpose. If this ever needs a method the other does not have, the seam was wrong.
    expect(Object.keys(singleRepository(url))).toEqual(Object.keys(dbRepository()))
  })

  it('parses the feed once and answers every question from it', async () => {
    const repository = singleRepository(url)
    await repository.source('anything')
    await repository.listings('anything')
    await repository.news('anything')
    expect(fetchCount()).toBe(1)
  })

  it('answers for any slug, because there is only one source', async () => {
    // §7.9 and the seam's own doc comment: every method is keyed by slug even in a deployment that serves one.
    expect(await singleRepository(url).source('literally-anything')).not.toBeNull()
  })

  it('caches under a tag rather than a time-to-live', async () => {
    expect(await tagsFor(() => singleRepository(url).source('x'))).toEqual(['source:single'])
  })

  it('renders the feed’s own name rather than inventing one', async () => {
    expect((await singleRepository(url).source('x'))?.name).toBe('Example Source')
  })

  it('refuses a private address, like every other fetch in this repository', async () => {
    await expect(singleRepository('https://localhost/s.json').source('x')).rejects.toThrow()
  })

  it('surfaces an unreachable feed as a named error, not as an empty source', async () => {
    givenUnreachable()
    await expect(singleRepository(url).source('x')).rejects.toThrow(/could not be reached/)
  })
})

describe('the hub repository in single mode', () => {
  it('throws rather than returning empty answers', () => {
    // Decision 3: an empty directory page is worse than a 404, because it says the catalogue is empty.
    expect(() => hub()).toThrow(/no hub/)
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: implement.** `feed.ts` is the one cached fetch-and-parse, marked `'use cache'` with `cacheLife('hours')`
      and `cacheTag('source:single')`; the three modules map its result into the same shapes `data/types.ts` produces
      from rows.
- [ ] **Step 4: make `repository()` choose** on `mode()`, and `hub()` throw in single mode.
- [ ] **Step 5: run to verify it passes**, commit — `feat(web): add the single-source repository`

### Task 3: the proxy branch

**Files:**

- Modify: `apps/web/proxy.ts`
- Test: `apps/web/__tests__/proxy.test.ts` (existing, extended)

**Interfaces:**

- Consumes: `mode()` from Task 1, the locale middleware from milestone 5.

- [ ] **Step 1: write the failing test.**

```ts
describe('the proxy in single mode', () => {
  it('rewrites the root onto the one source', async () => {
    expect(await destinationOf('/', singleMode)).toBe('/sources/single')
  })

  it('rewrites the root of a non-default locale too', async () => {
    expect(await destinationOf('/de', singleMode)).toBe('/de/sources/single')
  })

  it('refuses the hub-only routes rather than rendering them empty', async () => {
    // §7.9: hub navigation, submit, sources and the public API are not present in this mode.
    for (const path of ['/apps', '/sources', '/news', '/submit', '/api/v1/search']) {
      expect(await statusOf(path, singleMode)).toBe(404)
    }
  })

  it('leaves the storefront paths alone', async () => {
    expect(await destinationOf('/sources/single/apps', singleMode)).toBe('/sources/single/apps')
  })

  it('changes nothing at all in hub mode', async () => {
    expect(await destinationOf('/', hubMode)).toBe('/')
    expect(await statusOf('/apps', hubMode)).toBe(200)
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: implement.** The locale middleware runs first and the mode branch after it, so the rewrite is applied to
      an already-normalised path.
- [ ] **Step 4: run to verify it passes**, commit — `feat(web): route single-source deployments in the proxy`

### Task 4: the chrome knows the mode

**Files:**

- Modify: `apps/web/modules/storefront/chrome.tsx`, `apps/web/components/storefront/settings-sheet.tsx`
- Test: `apps/web/__tests__/modules/storefront/single-chrome.test.tsx`

§7.9: in single mode the shell is "Home, Apps, News and Settings exactly as today's site" — no Sources, no Submit.

- [ ] **Step 1: write the failing test.**

```tsx
it('shows four destinations in single mode and five in hub mode', () => {
  render(wrap(<StorefrontChrome mode='single'>x</StorefrontChrome>))
  expect(screen.queryByRole('link', { name: 'Sources' })).toBeNull()
  render(wrap(<StorefrontChrome mode='hub'>x</StorefrontChrome>))
  expect(screen.getByRole('link', { name: 'Sources' })).toBeInTheDocument()
})

it('drops the report link in single mode, because there is nobody to report to', () => {
  render(wrap(<StorefrontChrome mode='single'>x</StorefrontChrome>))
  expect(screen.queryByRole('link', { name: /Report/ })).toBeNull()
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: implement** — as a prop, not as a module-level read, so both shapes render in a story and a test.
- [ ] **Step 4: run to verify it passes**, commit — `feat(web): shape the shell for single-source mode`

### Task 5: the single-source end-to-end spec

**Files:**

- Create: `apps/web/__e2e-tests__/single.spec.ts`
- Modify: `apps/web/playwright.config.ts` (a project running the app with the two variables set)

§15's app row ends with "single-source mode renders".

- [ ] **Step 1: write the failing spec** — the root renders the source's storefront; an app page works; `/apps` and
      `/submit` are 404; the shell shows four destinations; a feed that 404s renders an error page rather than an empty
      one. Run at the eight widths in two schemes on Chromium and WebKit.
- [ ] **Step 2: run to verify they fail**, implement what they need, run to verify they pass.
- [ ] **Step 3:** commit — `test(web): prove single-source mode end to end`

### Task 6: Phase A gate

- [ ] **Step 1:** `pnpm check` && `pnpm test` && `pnpm e2e`
- [ ] **Step 2:** `pnpm build` twice — once with no mode set and once with `ALTSHELF_MODE=single`. Both must build, and
      the single build must not reach a database.
- [ ] **Step 3:** `pnpm exec knip` && `pnpm size-limit`
- [ ] **Step 4:** `pnpm plan:status`, commit the tracker if it changed.
- [ ] **Step 5: open the pull request** — `feat(web): milestone 8 phase A — single-source mode`

---

# Phase B — deploy your own, and the documentation

Lands as `docs: milestone 8 phase B — deploy your own and the documentation set`.

### Task 7: the deploy button

**Files:**

- Modify: `README.md`
- Test: `apps/web/__tests__/conventions/readme.test.ts`

§7.9: "The README has a 'Deploy your own' button with the two variables prefilled."

- [ ] **Step 1: write the failing test.**

```ts
describe('the deploy-your-own section', () => {
  it('exists, with a button', () => {
    expect(readme()).toMatch(/vercel\.com\/new\/clone/)
  })

  it('prefills exactly the two variables single mode needs', () => {
    const url = deployUrlFromReadme()
    expect(url.searchParams.getAll('env')).toEqual(['ALTSHELF_MODE', 'ALTSHELF_SOURCE_URL'])
  })

  it('describes each variable, so the form is not two blank boxes', () => {
    expect(deployUrlFromReadme().searchParams.get('envDescription')).toBeTruthy()
  })

  it('says what the mode is and is not', () => {
    // Somebody deploying this expects a site for their source, not a copy of the hub.
    expect(readme()).toMatch(/no database/i)
    expect(readme()).toMatch(/submissions|the hub/i)
  })
})
```

- [ ] **Step 2: run to verify it fails**, write the section, run to verify it passes.
- [ ] **Step 3:** commit — `docs: add the deploy-your-own section`

### Task 8: the documentation set is complete

**Files:**

- Modify: `README.md`, `CONTRIBUTING.md`, `CONTEXT.md`, `docs/patterns/data.md`,
  `docs/adr/0038-single-source-mode-is-deferred-past-launch.md`
- Create: `docs/adr/0039-single-source-mode-is-one-deployment-of-one-app.md`
- Test: `apps/web/__tests__/conventions/adr.test.ts` and `patterns.test.ts` (existing, extended)

§16 row 8's first word is "Docs". This is the task that makes that checkable.

- [ ] **Step 1: write the failing assertions.**

```ts
it('has an ADR for every decision this plan took that ADR 0038 deferred', () => {
  expect(adrTitles()).toContain('Single-source mode is one deployment of one app')
})

it('marks ADR 0038 superseded rather than leaving it contradicting the code', () => {
  expect(adr('0038').status).toMatch(/superseded by 0039/i)
})

it('defines every term the single-source code uses', () => {
  // CONTEXT.md is the vocabulary: a term used in code must be defined there.
  for (const term of ['single-source mode', 'hub mode', 'the catalogue repository']) {
    expect(contextMd().toLowerCase()).toContain(term)
  }
})

it('leaves no pattern file describing a seam that has one implementation', () => {
  expect(patternFile('data.md')).not.toMatch(/It has one implementation/)
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: write ADR 0039**, mark 0038 superseded, and update `CONTEXT.md` and `data.md` to describe two
      implementations rather than one and a plan.
- [ ] **Step 4: run to verify it passes**, commit — `docs: record the single-source decision and finish the docs`

### Task 9: Phase B gate

- [ ] **Step 1:** `pnpm check` && `pnpm test`
- [ ] **Step 2 — the maintainer's: click the button.** Deploy from the README into a scratch Vercel project pointed at
      the STiX feed, and confirm the deployed site renders that source and 404s `/apps`. Delete the project afterwards.
- [ ] **Step 3:** `pnpm plan:status`, commit the tracker if it changed.
- [ ] **Step 4: open the pull request** — `docs: milestone 8 phase B — deploy your own and the documentation set`

---

# Phase C — the announcement

Lands as `feat(web): milestone 8 phase C — the announcement post`.

### Task 10: the announcement store

**Files:**

- Create: `apps/web/content/announcements/.gitkeep`, `apps/web/data/announcements.ts`
- Test: `apps/web/__tests__/data/announcements.test.ts`

**Interfaces:**

- Produces:

```ts
export interface Announcement {
  slug: string
  title: string
  /** An ISO instant. The page formats it, as it does every other date. */
  date: string
  summary: string
  /** Markdown body, already sanitised at read time. */
  body: string
}

export function announcements(): Promise<readonly Announcement[]>
```

Decision 4: committed Markdown, reviewed like every other change.

- [ ] **Step 1: write the failing test.**

```ts
describe('announcements', () => {
  it('reads every file in the content directory, newest first', async () => {
    expect((await announcements()).map((post) => post.slug)).toEqual(['a-new-home', 'hello'])
  })

  it('refuses a post with no title or no date rather than rendering a blank headline', async () => {
    await expect(readAnnouncement(withoutFrontmatter)).rejects.toThrow()
  })

  it('is read at build and cached under the catalogue tag', async () => {
    expect(await tagsFor(announcements)).toEqual(['catalog'])
  })

  it('escapes raw HTML in the body', async () => {
    // Committed content is ours, but the render path is the same one publisher text uses and it should be safe by
    // construction rather than by trust.
    expect((await readAnnouncement(withScriptTag)).body).not.toContain('<script')
  })
})
```

- [ ] **Step 2: run to verify it fails**, implement, run to verify it passes.
- [ ] **Step 3:** commit — `feat(web): add the announcement store`

### Task 11: announcements on `/news`

**Files:**

- Modify: `apps/web/app/[locale]/(hub)/news/page.tsx`
- Modify: `apps/web/messages/en-GB.json`
- Test: `apps/web/__tests__/app/news.test.tsx` (existing, extended)

- [ ] **Step 1: write the failing test.**

```tsx
it('puts AltShelf’s own posts above the catalogue’s', async () => {
  render(wrap(await News({ params: localeParams })))
  const headings = screen.getAllByRole('heading', { level: 2 }).map((node) => node.textContent)
  expect(headings[0]).toBe('AltShelf is open')
})

it('attributes them to AltShelf rather than to a source', async () => {
  render(wrap(await News({ params: localeParams })))
  expect(within(screen.getByRole('article', { name: 'AltShelf is open' })).getByText('AltShelf')).toBeInTheDocument()
})

it('shows the catalogue’s items unchanged below them', async () => {
  render(wrap(await News({ params: localeParams })))
  expect(screen.getByRole('article', { name: /publisher item/ })).toBeInTheDocument()
})
```

- [ ] **Step 2: run to verify it fails**, implement, run to verify it passes.
- [ ] **Step 3:** commit — `feat(web): show AltShelf's announcements on the news page`

### Task 12: the launch post

**Files:**

- Create: `apps/web/content/announcements/altshelf-is-open.md`

§16: "announcement post as the first hub news item."

- [ ] **Step 1: write it.** What AltShelf is, what it is not — not a store, not a host, not a moderator (the identity
      section of `CLAUDE.md` and `/about` are the source for that wording) — how a source gets added, and where the code
      is. Sentence case, App Store vocabulary, nothing technical on screen.
- [ ] **Step 2: check it against `/about`** so the two do not say different things about the same policy.
- [ ] **Step 3: run `pnpm test`** — Task 10's schema test is what catches a missing date.
- [ ] **Step 4:** commit — `docs: write the launch announcement`

### Task 13: Phase C gate

- [ ] **Step 1:** `pnpm check` && `pnpm test` && `pnpm e2e` && `pnpm build`
- [ ] **Step 2:** `pnpm plan:status`, commit the tracker if it changed.
- [ ] **Step 3: open the pull request** — `feat(web): milestone 8 phase C — the announcement post`

---

# Phase D — the launch gate

Lands as `chore: milestone 8 phase D — close the launch milestone`. Most of this phase is waiting, and none of it is
code. That is what the milestone is.

### Task 14: make "no open P1 issues" evaluable

**Files:**

- Create: `.github/ISSUE_TEMPLATE/config.yml` additions if needed
- Modify: `CONTRIBUTING.md`

Decision 5.

- [ ] **Step 1 — the maintainer's: create the `P1` label** on the repository, described as "a visitor-facing failure or
      a security issue; blocks a release".
- [ ] **Step 2: write the triage paragraph** in `CONTRIBUTING.md`: what earns P1, who applies it, and that an open P1
      blocks the launch gate.
- [ ] **Step 3:** commit — `docs: define the P1 label and the triage rule`

### Task 15: the seven-day watch

§16's acceptance: "all workflows green for seven days".

- [ ] **Step 1: start the clock** on the day Phase C merges to main. Record the date here: **started
      \_\_\_\_-\_\_-\_\_**.
- [ ] **Step 2: check daily** that `ci`, `e2e`, `lighthouse`, `registry`, `release`, `discover`, `health`, `stix-sync`,
      `stix-links` and `mirror-feeds` are all green, and record each day's result in the Phase D pull request body. A
      workflow that has not been triggered in the window is not green; trigger it manually.
- [ ] **Step 2b: be told when an index run never starts.** Something outside GitHub asks `/api/health` once a day and
      complains when `lastIndexedAt` is more than two days old. A run that fails shows red; one that GitHub never starts
      leaves no trace, and `health.yml` runs only after one.
- [ ] **Step 3: fix whatever the week finds**, and restart the clock on any failure that was a real defect. A week with
      a fix in the middle of it is not seven green days.

### Task 16: the Speed Insights week

§16: "Speed Insights reviewed for a week." §7.10's budgets are lab numbers; this is the field.

- [ ] **Step 1: read the field data** for `/`, `/apps`, an app page and a source page after seven days of real traffic:
      LCP, CLS, INP and TBT at p75 and p95.
- [ ] **Step 2: record them** in the Phase D pull request body beside the lab numbers from `pnpm lighthouse`.
- [ ] **Step 3: open an issue for every route where the field number misses §7.10's budget**, labelled by severity. A
      miss is not automatically P1; a page nobody can use is.

### Task 17: the archive

§13.4, deferred here by milestone 7: the old repository is archived 90 days after the mirror starts, and archiving does
not stop the mirror.

- [ ] **Step 1: check the date** the mirror first ran, recorded in milestone 7's acceptance section.
- [ ] **Step 2 — the maintainer's: if 90 days have passed, archive `STiXzoOR/altsource`** and confirm afterwards that
      `mirror-feeds.yml` still pushes and both old URLs still serve.
- [ ] **Step 3: if 90 days have not passed**, record the date it comes due here and leave it. This is the one thing in
      this plan that is allowed to outlive it, because §13.4 sets the date and not this milestone.

### Task 18: close the milestone, and the project's build-out

- [ ] **Step 1:** `pnpm check`, `pnpm test`, `pnpm e2e`, `pnpm build`, `pnpm exec knip`, `pnpm size-limit`,
      `pnpm lighthouse`
- [ ] **Step 2: confirm no open P1** — `gh issue list --label P1 --state open` returns nothing.
- [ ] **Step 3: confirm seven green days** from Task 15's record.
- [ ] **Step 4: walk every milestone's "Deferred out of this milestone" table** — 4, 5, 6, 7 and this one — and confirm
      every row is either done, abandoned with a reason written down, or carried into a new plan document. Constraint
      11: there is no "later" after this milestone.
- [ ] **Step 5:** `pnpm plan:status` and commit the tracker. Every phase should read done.
- [ ] **Step 6: verify no local path or secret leaked** —
      `git log -p origin/main..HEAD | grep -nE '/Users/|/home/|BEGIN .*PRIVATE KEY'` returns nothing.
- [ ] **Step 7: open the pull request** — `chore: milestone 8 phase D — close the launch milestone`, carrying the seven
      days of workflow results, the field numbers beside the lab numbers, and the deferred-table walk.

---

## Milestone acceptance

From spec §16. Both must hold before the milestone is closed.

1. **No open P1 issues.**
2. **All workflows green for seven days.**

And the milestone's own additions: single-source mode renders from a feed with no database and the same pages the hub
uses; the deploy button works from the README; the announcement is the first item on `/news`; ADR 0038 is superseded by
a record of what was actually built; every earlier milestone's deferred table is closed out.

## Deferred out of this milestone

Constraint 11 makes this table different from the others: this is the last milestone, so nothing here waits on a
milestone that does not exist. Every row is abandoned with a reason, or names the plan document that picks it up.

| Deferred                                                      | Against             | Why                                                                                                                                                                                           |
| ------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A scaffolder (`altshelf create`) for a standalone site        | Abandoned           | §7.9 listed it as one of three possible shapes. Decision 2 took a different one, and a scaffolder would be a third product with its own upgrade path. If it is ever wanted, it is a new spec. |
| Archiving `STiXzoOR/altsource`                                | Task 17, by date    | §13.4 puts it 90 days after the mirror starts. It is scheduled, not deferred; Task 17 records the date it comes due.                                                                          |
| Anything an earlier milestone deferred and Task 18 finds open | A new plan document | If Task 18's walk finds a live row with nowhere to go, it gets its own dated plan in `docs/plans/`. Silence is the one outcome ADR 0025 forbids.                                              |
