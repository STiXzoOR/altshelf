# AltShelf Milestone 7 — STiX and the brand

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> `pnpm plan:status` rewrites `docs/plans/PROGRESS.md` from those checkboxes; run it after every task.

**Status:** not started

**Goal:** deliver spec §16 milestone 7 — move STiX Apps into this repository and keep its old URLs serving, then give
AltShelf an identity of its own. Two halves that share a milestone because they are the same act: STiX stops being the
site and becomes one source on it, and the site needs a face that is not STiX's.

**Architecture:** STiX Apps becomes a workspace like any other (ADR 0003). `sources/stix/` holds the content tree
exactly as `altsource` holds it today; `altshelf build` — already ported and tested in milestone 2 — turns it into two
feeds; Turborepo makes `@altshelf/web#build` depend on that, and the web app copies the result into `public/feeds/stix/`
so `altshelf.app/feeds/stix/source.json` is a real static file. Two registry entries point at it, grouped, so the
storefront milestone 4 built renders it with no new code at all. The old repository keeps serving through a mirror that
runs after every production deploy, so nothing anyone has installed breaks. The brand half is M7's method run again:
candidates generated in code from `packages/ui/src/brand/`, rasterised by a script, size-guarded by a test — never a
binary someone drew and committed.

**Tech Stack:** the existing `@altshelf/cli` (`build`, `sync`, `check-links`, `release`), Turborepo task dependencies,
GitHub Actions with the App identity from milestone 6, `next/font/local` for the vendored wordmark subset, `sharp` or
the existing raster script for the PNG sizes, vitest for the size and contrast guards, `design.md` for the identity
record.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md`. §13 the migration in full, §13.4 the mirror and the sunset, §14
the brand, §7.6 fonts and icons, §8.5 what `DESIGN.md` must record, §3.6 the workflow table, Appendix A the file-by-file
move. Read the section a task cites before starting it.

**Reference:** the `altsource` checkout. **Its path is machine-local and must never enter a commit**: every task and
script reads it from `$ALTSOURCE_DIR`.

## Phases

| Phase | Delivers                                                 | Branch                      |
| ----- | -------------------------------------------------------- | --------------------------- |
| A     | `sources/stix`, the feed build, the two registry entries | `feat/m7-phase-a-stix-move` |
| B     | The three STiX workflows, the mirror, the old repository | `feat/m7-phase-b-workflows` |
| C     | The AltShelf identity: the brand module and its assets   | `feat/m7-phase-c-identity`  |
| D     | The identity applied everywhere, `DESIGN.md`, the gate   | `feat/m7-phase-d-applied`   |

---

## Decisions this plan takes

1. **`sources/stix` builds to its own `dist/` and `apps/web` copies it.** §13.1 says the build writes into
   `apps/web/public/feeds/stix/`. Having one workspace write into another's tree makes the output un-cacheable by
   Turborepo and gives `altshelf build` a flag it does not have. Instead `sources/stix` builds to `sources/stix/dist`,
   which is what `outputs` already declares, and `apps/web`'s `prebuild` copies it beside the `DESIGN.md` copy it
   already does. Same files at the same URLs; no change to `@altshelf/cli`, so **no changeset is required by this
   milestone** unless a task later needs one.
2. **The content moves as a copy, not as a git subtree.** Appendix A lists what moves; the history stays in `altsource`,
   which is not being deleted and is being archived with its history intact. A subtree merge would import a thousand
   commits about a site that no longer exists.
3. **The identity is generated, never drawn.** §14 says candidates come from a brand module and are rasterised by a
   script, and M7 — the milestone this one is named after — did it that way. A committed PNG nobody can regenerate is
   the failure mode this avoids.
4. **STiX keeps its own identity.** §14's last line. The Obsidian icon and Chakra Petch wordmark stay, scoped to the
   STiX source pages by `next/font/local` as §7.6 already has them. The AltShelf mark never replaces them.
5. **The mirror pushes, and the archive waits.** §13.4: the mirror runs after each production deploy and the old
   repository is archived after 90 days, which does not stop the mirror. This plan sets the mirror up and records the
   archive date; it does not archive anything.

## Global Constraints

Every task's requirements implicitly include this section.

1. **No `index.*` file anywhere, and no barrel.**
2. **No `lucide-react`, no Radix, no `vaul`.**
3. **Dependency versions live in the catalog** and nowhere else.
4. **A workspace declares only what it imports.**
5. **Tests are not colocated.**
6. **vitest only. HTTP is mocked with MSW.**
7. **Conventional Commits**, scope from the enumerated list. STiX content and workflows are `stix`; the brand module is
   `ui`; applying it in the app is `web`; workflow files are `ci`.
8. **Nothing technical appears on screen.** The STiX storefront shows what every other source's does.
9. **No absolute local path, home directory or machine name ever enters a commit.** The `altsource` checkout is reached
   through `$ALTSOURCE_DIR` with no default. This milestone copies a whole tree out of it, which makes it the milestone
   most likely to break this rule; Task 3 and Task 20 both check.
10. **Nothing is deferred silently.**
11. **The published feed URLs are a contract.** `https://altshelf.app/feeds/stix/source.json` and `source.pal.json`, and
    the old repository's URLs, must serve the same bytes the old site served, forever. A test asserts it.
12. **The brand mark is generated from `packages/ui/src/brand/` and size-guarded.** No committed raster without a script
    that reproduces it.

---

# Phase A — the content move and the feed build

Lands as `feat(stix): milestone 7 phase A — the content move and the feed build`.

### Task 1: the `sources/stix` workspace

**Files:**

- Create: `sources/stix/package.json`, `sources/stix/.gitignore`, `sources/stix/AGENTS.md`
- Modify: `pnpm-workspace.yaml` (already lists `sources/*` — confirm), `turbo.json`
- Test: `apps/web/__tests__/conventions/workspaces.test.ts` (existing shape tests, extended)

**Interfaces:**

- Produces: the workspace `@altshelf/stix` (private), with scripts `build` (`altshelf build`), `sync` (`altshelf sync`),
  `check-links` (`altshelf check-links`) and `validate` (`altshelf validate`).

- [ ] **Step 1: write the failing test.**

```ts
describe('the STiX workspace', () => {
  it('is private, because it is content and not a package', () => {
    expect(manifest('sources/stix').private).toBe(true)
  })

  it('depends on the CLI it builds with, and on nothing else', () => {
    expect(Object.keys(manifest('sources/stix').devDependencies ?? {})).toEqual(['@altshelf/cli'])
  })

  it('names no version literal', () => {
    // Constraint 3.
    for (const range of Object.values(manifest('sources/stix').devDependencies ?? {})) {
      expect(range).toMatch(/^(catalog:|workspace:)/)
    }
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: create the workspace.** `sources/stix/.gitignore` ignores `dist/`; the manifest's `build` script is
      `altshelf build`.
- [ ] **Step 4: run to verify it passes**, commit — `feat(stix): add the STiX source workspace`

### Task 2: the content

**Files:**

- Create: `sources/stix/apps/**`, `sources/stix/news/**`, `sources/stix/assets/**`, `sources/stix/source.meta.json`,
  `sources/stix/state/**` — copied from `$ALTSOURCE_DIR`
- Test: `sources/stix/__tests__/content.test.ts`

Appendix A's last content row. This is a copy, not a rewrite (Decision 2).

- [ ] **Step 1: write the failing test.** It is the only thing standing between "the content moved" and "most of the
      content moved".

```ts
describe('the STiX content tree', () => {
  it('validates', async () => {
    expect(await runCli(['validate'], { cwd: 'sources/stix' })).toMatchObject({ code: 0 })
  })

  it('has an entry for every app the old feed carried', async () => {
    // The old published feed is the fixture: whatever it lists is what visitors have installed.
    const published = await readFixture('__tests__/fixtures/old-source.json')
    const built = JSON.parse(await readFile('sources/stix/dist/source.json', 'utf8'))
    expect(built.apps.map((app) => app.bundleIdentifier).sort()).toEqual(
      published.apps.map((app) => app.bundleIdentifier).sort()
    )
  })

  it('has an entry for every news item the old feed carried', async () => {
    const published = await readFixture('__tests__/fixtures/old-source.json')
    const built = JSON.parse(await readFile('sources/stix/dist/source.json', 'utf8'))
    expect(built.news.map((item) => item.identifier).sort()).toEqual(
      published.news.map((item) => item.identifier).sort()
    )
  })

  it('references no asset that is not in the tree', async () => {
    expect(await missingAssets('sources/stix')).toEqual([])
  })
})
```

- [ ] **Step 2: record the old feed as a fixture.** `curl` the currently published `source.json` and `source.pal.json`
      into `sources/stix/__tests__/fixtures/`. They are the contract Constraint 11 names, and they are the only reason
      this test can be honest.
- [ ] **Step 3: run to verify it fails.**
- [ ] **Step 4: copy the tree** from `$ALTSOURCE_DIR`, then run `pnpm --filter @altshelf/stix build`.
- [ ] **Step 5: run to verify it passes.**
- [ ] **Step 6:** commit — `feat(stix): move the STiX content tree into the repository`

### Task 3: the base URL and the publish path

**Files:**

- Modify: `sources/stix/source.meta.json`, `apps/web/package.json` (`prebuild`), `turbo.json`
- Test: `apps/web/__tests__/conventions/feeds.test.ts`

§13.1: `baseURL` becomes `https://altshelf.app/feeds/stix/`, and `@altshelf/web#build` depends on `stix#build`.

- [ ] **Step 1: write the failing test.**

```ts
describe('the published STiX feed', () => {
  it('resolves its URLs against the AltShelf domain', () => {
    expect(meta().baseURL).toBe('https://altshelf.app/feeds/stix/')
  })

  it('is copied into public/feeds/stix by prebuild', () => {
    expect(webManifest().scripts.prebuild).toContain('sources/stix/dist')
  })

  it('is built before the web app builds', () => {
    // Without the dependency the first deploy after a content change serves the previous feed, silently.
    expect(turbo().tasks['@altshelf/web#build'].dependsOn).toContain('@altshelf/stix#build')
  })

  it('carries no local path anywhere in the built feed', () => {
    // Constraint 9. A build that inlines a machine path publishes it to the world.
    expect(readFileSync('sources/stix/dist/source.json', 'utf8')).not.toMatch(/\/Users\/|\/home\//)
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: wire it.** `prebuild` gains the copy; `turbo.json` gains the dependency and lists `public/feeds/**`
      among `@altshelf/web#build`'s outputs.
- [ ] **Step 4: run to verify it passes**, then `pnpm build` from a clean tree and confirm the files land.
- [ ] **Step 5:** commit — `feat(stix): publish the STiX feed from the AltShelf domain`

### Task 4: the two registry entries

**Files:**

- Create: `packages/registry/registry/sources/stix.json`, `packages/registry/registry/sources/stix-pal.json`
- Test: `packages/registry/__tests__/stix.test.ts`

§13.2: both carry `group: stix`, so the source page shows them as one source with two feeds and the store switch picks
the right one.

- [ ] **Step 1: write the failing test.**

```ts
describe('the STiX registry entries', () => {
  it('points at the feeds this repository publishes', () => {
    expect(entry('stix').url).toBe('https://altshelf.app/feeds/stix/source.json')
    expect(entry('stix-pal').url).toBe('https://altshelf.app/feeds/stix/source.pal.json')
  })

  it('is community trust with no flags, because self-declaring official is a claim', () => {
    // ADR 0003 and §13.2. Owning the repository does not make the source official; it makes it ours.
    expect(entry('stix')).toMatchObject({ trust: 'community', flags: [] })
  })

  it('groups both entries so the storefront shows one source with two feeds', () => {
    expect(entry('stix').group).toBe('stix')
    expect(entry('stix-pal').group).toBe('stix')
  })

  it('passes the registry lint', async () => {
    expect(await runRegistryLint()).toMatchObject({ errors: [] })
  })
})
```

- [ ] **Step 2: run to verify it fails**, write the entries, run to verify it passes.
- [ ] **Step 3: index them** — `pnpm indexer:run` against a local database and confirm both appear.
- [ ] **Step 4:** commit — `feat(registry): add the STiX source entries`

### Task 5: the grouped storefront

**Files:**

- Modify: `apps/web/data/db/source.ts`, `apps/web/modules/storefront/source-header.tsx`,
  `apps/web/components/storefront/store-switch.tsx` (only if the group changes its props)
- Test: `apps/web/__tests__/app/sources/grouped.test.tsx`

§13.2's consequence: two registry entries, one storefront. The store switch already exists; what does not exist is a
source page that knows two feeds are one source.

- [ ] **Step 1: write the failing test.**

```tsx
describe('a grouped source', () => {
  it('renders one storefront for both entries', async () => {
    render(wrap(await SourcePage({ params: paramsFor('stix') })))
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('offers both feeds through the store switch', async () => {
    render(wrap(await SourcePage({ params: paramsFor('stix') })))
    await user.click(screen.getByRole('button', { name: 'Store' }))
    expect(screen.getByRole('option', { name: 'PAL' })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Classic' })).toBeInTheDocument()
  })

  it('adds the feed the chosen store can install', async () => {
    render(wrap(await SourcePage({ params: paramsFor('stix') })))
    await chooseStore('pal')
    expect(screen.getByRole('link', { name: /Add this source/ })).toHaveAttribute(
      'href',
      expect.stringContaining('source.pal.json')
    )
  })

  it('serves the second entry’s own URL too, rather than 404ing it', async () => {
    // Somebody will link to /sources/stix-pal. It redirects to the group's page.
    await expect(SourcePage({ params: paramsFor('stix-pal') })).rejects.toMatchObject({ digest: expect.any(String) })
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: implement.** The group is resolved behind the seam in `data/db/source.ts`; the page does not learn what
      a group is beyond receiving a second feed URL.
- [ ] **Step 4: run to verify it passes**, commit — `feat(web): render a grouped source as one storefront`

### Task 6: Phase A gate

- [ ] **Step 1:** `pnpm check` && `pnpm test` && `pnpm build`
- [ ] **Step 2: fetch the built feed from a preview** and diff it against the recorded fixture from Task 2. Anything but
      `baseURL` differing is a bug.
- [ ] **Step 3:** `pnpm exec knip`
- [ ] **Step 4:** `pnpm plan:status`, commit the tracker if it changed.
- [ ] **Step 5: open the pull request** — `feat(stix): milestone 7 phase A — the content move and the feed build`

---

# Phase B — the workflows, the mirror and the old repository

Lands as `ci: milestone 7 phase B — the STiX workflows and the feed mirror`.

### Task 7: the three STiX workflows

**Files:**

- Create: `.github/workflows/stix-sync.yml`, `.github/workflows/stix-links.yml`, `.github/workflows/stix-release.yml`
- Test: `apps/web/__tests__/conventions/workflows.test.ts` (extended from milestone 6)

§13.3: today's workflows with paths updated, committing through the App identity so production deploys trigger.

- [ ] **Step 1: extend the failing conventions test.**

```ts
it('runs the STiX sync every six hours', () => {
  expect(workflow('stix-sync').on.schedule[0].cron).toBe('0 */6 * * *')
})

it('commits as the App and not as the default token', () => {
  // A commit by GITHUB_TOKEN does not trigger a deploy, so a sync would update the content and never publish it.
  for (const name of ['stix-sync', 'stix-links', 'stix-release']) {
    expect(JSON.stringify(workflow(name))).toContain('GITHUB_APP_ID')
    expect(JSON.stringify(workflow(name))).not.toContain('secrets.GITHUB_TOKEN')
  }
})

it('scopes each STiX workflow to the STiX tree', () => {
  expect(workflow('stix-sync').jobs.sync.steps.some((step) => String(step.run).includes('sources/stix'))).toBe(true)
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: port the three workflows** from `$ALTSOURCE_DIR/.github/workflows/`, changing the paths to
      `sources/stix` and the identity to the App. Nothing else about them changes: they work today.
- [ ] **Step 4: run to verify it passes**, commit — `ci: add the STiX sync, links and release workflows`

### Task 8: the mirror

**Files:**

- Create: `.github/workflows/mirror-feeds.yml`
- Test: `apps/web/__tests__/conventions/workflows.test.ts` (extended)

§13.4: after each production deploy, check out `STiXzoOR/altsource` at `gh-pages`, replace `source.json`,
`source.pal.json` and `assets/`, and push with the App identity. The old URLs keep serving current data indefinitely.

- [ ] **Step 1: write the failing test** — it triggers on a production deployment status and not on a preview; it pushes
      to `gh-pages` on the old repository and to nothing else; it replaces exactly the three paths and deletes nothing
      outside them.
- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: create the `gh-pages` branch once**, from the last `dist/` the old repository built. This is the
      maintainer's, and it is the step that makes the mirror possible at all.
- [ ] **Step 4: write the workflow**, run to verify the test passes.
- [ ] **Step 5:** commit — `ci: mirror the built feeds to the old repository`

### Task 9: prove the old URLs still serve

**Files:**

- Create: `apps/web/__tests__/conventions/old-urls.test.ts`

Constraint 11 is a promise to people who installed a source two years ago. It deserves a test rather than a memory.

- [ ] **Step 1: write the test.**

```ts
describe('the old feed URLs', () => {
  it('are recorded, so nothing quietly stops serving them', () => {
    expect(OLD_FEED_URLS).toEqual([
      'https://stixzoor.github.io/altsource/source.json',
      'https://stixzoor.github.io/altsource/source.pal.json'
    ])
  })

  it('are mirrored by a workflow that runs on every production deploy', () => {
    expect(workflow('mirror-feeds').on).toHaveProperty('deployment_status')
  })
})
```

- [ ] **Step 2: run it**, then verify by hand: after the first production deploy, `curl` both old URLs and confirm they
      carry the same app list the new ones do.
- [ ] **Step 3:** commit — `test(web): record the old feed URLs as a contract`

### Task 10: the old repository's notices

**Files (in `$ALTSOURCE_DIR`, not this repository):**

- Modify: its `README.md`, its `source.meta.json` description
- Create: a final news item, "STiX Apps has a new home"

§13.4's last sentences. This is work in the other repository; it is listed here because §16 assigns it to this milestone
and Constraint 10 forbids leaving it unrecorded.

- [ ] **Step 1 — the maintainer's: add the banner** to the old README, linking to `https://altshelf.app/sources/stix`.
- [ ] **Step 2 — the maintainer's: add the sentence** to `source.meta.json`'s description, so a client that shows a
      source's description shows it.
- [ ] **Step 3 — the maintainer's: write the news item** in the old repository's content tree, so it appears in every
      client that has the source installed. This is the only channel that reaches existing users.
- [ ] **Step 4: record the date** the mirror first ran in this plan's acceptance section; the 90-day archive clock
      (§13.4) starts there.

### Task 11: Phase B gate

- [ ] **Step 1:** `pnpm check` && `pnpm test`
- [ ] **Step 2 — the maintainer's: run `stix-sync.yml` manually** and confirm it commits, and that the commit triggers a
      production deploy.
- [ ] **Step 3 — the maintainer's: confirm the mirror ran** after that deploy and that both old URLs serve the new
      content.
- [ ] **Step 4 — the maintainer's: add the new URL on a device.** §16's acceptance: `altstore://` add of
      `https://altshelf.app/feeds/stix/source.json` works.
- [ ] **Step 5:** `pnpm plan:status`, commit the tracker if it changed.
- [ ] **Step 6: open the pull request** — `ci: milestone 7 phase B — the STiX workflows and the feed mirror`

---

# Phase C — the AltShelf identity

Lands as `feat(ui): milestone 7 phase C — the AltShelf identity`.

§14's requirements, in full: a mark that reads at 28 px in the sidebar and 180 px as a touch icon; a shelf motif; works
on the midnight hero and on white; a wordmark font chosen and vendored as a subset.

### Task 12: the brand module

**Files:**

- Create: `packages/ui/src/brand/mark.tsx`, `packages/ui/src/brand/palette.ts`
- Modify: `packages/ui/package.json` (the `exports` map gains `./brand/*`)
- Test: `packages/ui/__tests__/brand/mark.test.tsx`

**Interfaces:**

- Produces:

```ts
export interface MarkProps {
  /** Rendered size in CSS pixels. The geometry adapts: below 32 the shelf loses its third rail. */
  size: number
  /** `mark` is the glyph alone; `lockup` is the glyph with the wordmark beside it. */
  variant?: 'mark' | 'lockup'
  /** Which ground it sits on. Decides the two fills. */
  on?: 'light' | 'dark' | 'tint'
  title?: string
}

export function Mark(props: MarkProps): ReactElement
```

- [ ] **Step 1: write the failing test.**

```tsx
describe('the AltShelf mark', () => {
  it('renders as SVG with no raster inside it', () => {
    const { container } = render(<Mark size={28} />)
    expect(container.querySelector('svg')).not.toBeNull()
    expect(container.querySelector('image')).toBeNull()
  })

  it('drops detail below 32px so it reads in the sidebar', () => {
    // §14: it has to read at 28. A mark that is a smaller version of the big one is a smudge at 28.
    expect(railCount(render(<Mark size={28} />))).toBe(2)
    expect(railCount(render(<Mark size={180} />))).toBe(3)
  })

  it('meets 3:1 against every ground it declares', () => {
    for (const on of ['light', 'dark', 'tint'] as const) {
      expect(contrastOf(<Mark size={64} on={on} />)).toBeGreaterThanOrEqual(3)
    }
  })

  it('is labelled when it is given a title and hidden when it is not', () => {
    expect(render(<Mark size={28} title='AltShelf' />).getByRole('img', { name: 'AltShelf' })).toBeInTheDocument()
    expect(render(<Mark size={28} />).container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('uses only tokens from globals.css, never a literal colour', () => {
    // ADR 0036 and Constraint 3 of the design system: the brand is not a second palette.
    expect(sourceOf('packages/ui/src/brand/mark.tsx')).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: design and implement.** This is the design pass: generate several candidates in the module, render them
      into a story, and pick one. The shelf motif is the brief; AltStore's teal is already the key colour, and
      `linear-gradient(315deg, #025267, #0f7e82 50%)` is recorded in milestone 4's deferred table as a reference for the
      gradient.
- [ ] **Step 4: run to verify it passes.**
- [ ] **Step 5: add a story** showing every size and every ground, in both schemes.
- [ ] **Step 6:** commit — `feat(ui): add the AltShelf brand module`

### Task 13: the wordmark font

**Files:**

- Create: `packages/ui/src/brand/fonts/<chosen>.woff2` (a subset), `packages/ui/src/brand/wordmark.tsx`
- Test: `packages/ui/__tests__/brand/wordmark.test.ts`

§7.6: "The AltShelf wordmark font is chosen in the identity milestone."

- [ ] **Step 1: write the failing test.**

```ts
describe('the vendored wordmark font', () => {
  it('is subset to the characters the wordmark uses', () => {
    // The wordmark is eight letters. Shipping a full face is fifty times the bytes for no benefit.
    expect(glyphCount(fontFile)).toBeLessThanOrEqual(16)
  })

  it('is under eight kilobytes', () => {
    expect(statSync(fontFile).size).toBeLessThan(8 * 1024)
  })

  it('has a licence file beside it naming its terms', () => {
    // A vendored font with no licence is a legal problem in a public repository.
    expect(existsSync(join(dirname(fontFile), 'LICENCE.txt'))).toBe(true)
  })

  it('is loaded through next/font/local and never from a network', () => {
    expect(sourceOf('apps/web/modules/shell/fonts.ts')).toContain('next/font/local')
    expect(sourceOf('apps/web/modules/shell/fonts.ts')).not.toMatch(/fonts\.googleapis|fonts\.gstatic/)
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: choose, subset and vendor the face**, with its licence beside it.
- [ ] **Step 4: run to verify it passes**, commit — `feat(ui): vendor the AltShelf wordmark face`

### Task 14: the raster script and the size guard

**Files:**

- Create: `packages/ui/scripts/brand-assets.ts`
- Create (generated): `apps/web/public/icon.svg`, `apps/web/public/apple-touch-icon.png`,
  `apps/web/public/icon-192.png`, `apps/web/public/icon-512.png`, `apps/web/public/og-mark.png`
- Modify: root `package.json` (`brand:assets`)
- Test: `packages/ui/__tests__/brand/assets.test.ts`

§14: rasterised by a script, size-guarded by a test. Decision 3: no committed raster without a script that reproduces
it.

- [ ] **Step 1: write the failing test.**

```ts
describe('the generated brand assets', () => {
  it('are exactly what the script produces', async () => {
    // The same drift test `design:sync` has. A hand-edited icon is a mark nobody can regenerate.
    for (const [path, bytes] of await generateBrandAssets()) {
      expect(readFileSync(path)).toEqual(bytes)
    }
  })

  it('emits every size the manifest and the head reference', () => {
    expect(generatedPaths()).toEqual(
      expect.arrayContaining(['icon.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'og-mark.png'])
    )
  })

  it('keeps every raster under its budget', () => {
    expect(statSync('apps/web/public/apple-touch-icon.png').size).toBeLessThan(20 * 1024)
    expect(statSync('apps/web/public/og-mark.png').size).toBeLessThan(40 * 1024)
  })

  it('renders the touch icon at exactly 180 square', () => {
    expect(dimensionsOf('apps/web/public/apple-touch-icon.png')).toEqual({ width: 180, height: 180 })
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: write the script**, and add `brand:assets` to the root scripts beside `design:sync`.
- [ ] **Step 4: run to verify it passes**, commit — `feat(ui): generate the AltShelf brand assets`

### Task 15: Phase C gate

- [ ] **Step 1:** `pnpm check` && `pnpm test`
- [ ] **Step 2:** `pnpm build-storybook` and review the brand story at every size in both schemes. §14's "reads at 28
      px" is a judgement, and this is where it is made.
- [ ] **Step 3:** `pnpm exec knip`
- [ ] **Step 4:** `pnpm plan:status`, commit the tracker if it changed.
- [ ] **Step 5: open the pull request** — `feat(ui): milestone 7 phase C — the AltShelf identity`, with the story build
      attached.

---

# Phase D — the identity applied

Lands as `feat(web): milestone 7 phase D — apply the identity`.

### Task 16: the mark everywhere the STiX brand was

**Files:**

- Modify: `apps/web/modules/hub/chrome.tsx`, `apps/web/components/storefront/wordmark.tsx`, `apps/web/app/manifest.ts`,
  `apps/web/app/[locale]/layout.tsx`, `apps/web/modules/hub/og-card.tsx`
- Test: `apps/web/__tests__/conventions/brand.test.ts`

- [ ] **Step 1: write the failing test.**

```ts
describe('the identity is applied', () => {
  it('renders the AltShelf mark in the hub chrome', () => {
    render(wrap(<HubChrome section='home'>x</HubChrome>))
    expect(screen.getByRole('img', { name: 'AltShelf' })).toBeInTheDocument()
  })

  it('keeps the STiX identity on the STiX source pages', async () => {
    // §14's last line, Decision 4. STiX is one source now, and a source keeps its own face.
    render(wrap(await SourcePage({ params: paramsFor('stix') })))
    expect(screen.getByRole('img', { name: 'STiX Apps' })).toBeInTheDocument()
  })

  it('names every generated icon in the manifest', () => {
    expect(manifest().icons.map((icon) => icon.src)).toEqual(['/icon-192.png', '/icon-512.png'])
  })

  it('carries the touch icon in the head', () => {
    expect(renderedHead()).toContain('apple-touch-icon.png')
  })

  it('puts the mark on every Open Graph card', () => {
    expect(sourceOf('apps/web/modules/hub/og-card.tsx')).toContain('Mark')
  })
})
```

- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: apply it**, replacing milestone 5's placeholder mark in the manifest and the Open Graph card.
- [ ] **Step 4: run to verify it passes**, commit — `feat(web): apply the AltShelf identity`

### Task 17: record it in `DESIGN.md`

**Files:**

- Modify: `DESIGN.md` (the Overview and Components sections)
- Test: `apps/web/__tests__/conventions/design-document.test.ts` (existing, extended)

§16's acceptance: "the identity is applied everywhere the STiX brand was and recorded in `DESIGN.md`".

- [ ] **Step 1: extend the failing structure test** — the document names the mark, its two variants, its three grounds,
      the wordmark face and the licence it ships under, and points at the story.
- [ ] **Step 2: run to verify it fails.**
- [ ] **Step 3: write the section**, by hand — the frontmatter is generated and this is body (Constraint 10 of the
      design system).
- [ ] **Step 4: run `pnpm design:sync` and `pnpm design:lint`** and confirm the frontmatter did not change and the lint
      reports zero errors and zero warnings.
- [ ] **Step 5:** commit — `docs: record the AltShelf identity in DESIGN.md`

### Task 18: the visual regression baselines

**Files:**

- Modify: `apps/web/__e2e-tests-snapshots__/**`

Every page's chrome changed, so every baseline changed. §15 requires an updated baseline in the pull request that
changes one.

- [ ] **Step 1: run `pnpm e2e`** and read the failures. Every one should be the mark and nothing else; a diff anywhere
      else is a regression this task found.
- [ ] **Step 2: update the baselines** and review each image before committing it.
- [ ] **Step 3:** commit — `test(web): update the visual baselines for the new identity`

### Task 19: close the milestone

- [ ] **Step 1:** `pnpm check`, `pnpm test`, `pnpm e2e`, `pnpm build`, `pnpm exec knip`, `pnpm size-limit`
- [ ] **Step 2 — the maintainer's:** `pnpm lighthouse` against a preview; the budgets from §7.10 still hold with the new
      assets.
- [ ] **Step 3 — the maintainer's: add `https://altshelf.app/feeds/stix/source.json` on a device** and confirm the
      source appears with its apps. §16's second acceptance criterion.
- [ ] **Step 4 — the maintainer's: confirm the old URLs still serve** the same content, from a device that has the old
      source installed.
- [ ] **Step 5: verify no local path leaked** —
      `git log -p origin/main..HEAD | grep -nE '/Users/|/home/|ALTSOURCE_DIR='` returns nothing but `$ALTSOURCE_DIR`.
      This milestone copied a whole tree out of that checkout, so run it twice.
- [ ] **Step 6:** `pnpm plan:status` and commit the tracker.
- [ ] **Step 7: open the pull request** — `feat(web): milestone 7 phase D — apply the identity`

---

## Milestone acceptance

From spec §16. All three must hold before the milestone is closed.

1. **Old URLs serve current feeds** — both `gh-pages` URLs carry what the new build produced, and the mirror runs on
   every production deploy.
2. **`altstore://` add of the new URL works on a device** — for both the Classic and the PAL feed.
3. **The identity is applied everywhere the STiX brand was, and recorded in `DESIGN.md`** — with STiX keeping its own
   identity on its own source pages.

Record here, when Phase B lands: **the mirror first ran on \_\_\_\_-\_\_-\_\_**; §13.4's 90-day archive window ends 90
days later, and archiving does not stop the mirror.

## Deferred out of this milestone

| Deferred                                      | Against     | Why                                                                                                                                                                       |
| --------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Archiving `STiXzoOR/altsource` on GitHub      | Milestone 8 | §13.4 puts it 90 days after the mirror starts, which is past this milestone either way. Milestone 8's closing task carries the date.                                      |
| A second source in `sources/`                 | —           | Not planned. ADR 0003 makes STiX one source in the monorepo because it was already ours; the registry is how every other source arrives, and hosting more is not the job. |
| An animated or seasonal mark                  | —           | Abandoned. §14 asks for a mark that reads at 28 px on two grounds; anything else is scope nobody asked for.                                                               |
| Retiring the Astro site's repository entirely | —           | Refused. §13.4 keeps the old URLs serving indefinitely, and a deleted repository breaks every installed client.                                                           |
