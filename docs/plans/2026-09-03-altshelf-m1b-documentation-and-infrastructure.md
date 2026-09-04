# AltShelf Milestone 1b — documentation, design system and infrastructure

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** complete — merged as `feat: milestone 1b — documentation, design system and infrastructure`
([#1](https://github.com/STiXzoOR/altshelf/pull/1)).

**Goal:** finish spec §16 milestone 1 (Foundation) by delivering everything M1a did not: the repository on GitHub, the
Vercel project with previews and `altshelf.app`, Neon, and the whole documentation layer — `AGENTS.md`, `CONTEXT.md`,
`docs/patterns`, `docs/adr`, the community health files, the `.github` issue forms, and a `DESIGN.md` skeleton with its
generator, drift test and lint wired into the hook and CI.

**Architecture:** two phases that do not interleave. **Phase A** is infrastructure, run by the controller directly
against the maintainer's GitHub, Vercel and Neon accounts; it is outward-facing, not test-driven, and each step is
verified by reading the created resource back. **Phase B** is repository content, executed task-by-task under
subagent-driven development; every task is a document set plus a conventions test that fails before the documents exist
and passes after, so the documentation is enforced by CI rather than by good intentions.

**Tech Stack:** pnpm 12 workspaces, Turborepo, vitest (node preset, `tooling/vitest`), oxlint + oxfmt,
`@google/design.md` 0.4.0, lefthook, changesets, GitHub Actions, Vercel, Neon.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md`. Executors read the spec sections each task cites; the plan argues
from the spec and never restates it as the source of truth.

**Predecessor:** `docs/plans/2026-09-02-altshelf-m1a-foundation.md`, executed and merged as commits `c9e2e2c..e792b1f`.

---

## Global Constraints

Every task's requirements implicitly include this section. Values are copied verbatim from the spec.

- **No barrel files, no `index.*` file, anywhere** (spec §0 "Modules"). The house rule `no-index-files` in
  `lint/altshelf-style.mjs` enforces it; `lint/__tests__/fixtures/**` is the one exempt tree.
- **No Lucide, no Radix, no `vaul`** (spec §0). Enforced by `no-lucide` and `no-radix`.
- **The pnpm catalog is the single version source** (spec §0 "Dependency alignment"). A manifest references `catalog:`
  and never a literal version. Nothing else — no syncpack.
- **Conventional Commits**, subjects capped at 100 characters, scopes enumerated in `commitlint.config.mjs`: `web`,
  `ui`, `core`, `db`, `indexer`, `registry`, `cli`, `stix`, `docs`, `ci`, `lint`. There is no `spec` scope;
  documentation about the spec uses `docs`.
- **oxfmt settings** (spec §3.3): `printWidth: 120`, `tabWidth: 2`, `semi: false`, `singleQuote: true`,
  `trailingComma: "none"`, `proseWrap: "always"`. It reflows Markdown prose to 120 columns and merges consecutive
  bold-label lines into one paragraph — write such lines as a list. `**/AGENTS.md` and `**/CLAUDE.md` are in
  `ignorePatterns` and are _not_ formatted. `docs/research/**` is excluded deliberately (verbatim captures).
- **Tests are not colocated** (spec §3.3): `__tests__/` mirrors the source tree in each workspace. Repository-wide
  convention tests live in `apps/web/__tests__/conventions/` and `lint/__tests__/`.
- **vitest only**, `globals: true`, `vi.*`, presets from `tooling/vitest`. No jest, no `jest.*`.
- **Nothing committed may contain** a home directory, an absolute local path, a machine name, or a reference to the
  maintainer's other projects. Grep staged files before every commit. Both repositories are destined to be public.
- **The shell has `noclobber`**: `>` fails on an existing file, use `>|`. Recursive-delete commands and
  `git worktree remove --force` are blocked by a safety hook; do not try to work around them, and note that the hook
  matches the literal text of a command, so avoid quoting one even inside prose.
- **Milestone 4 owns the M8 design values.** M1b writes a `DESIGN.md` _skeleton_ whose tokens are generated from the
  `globals.css` that exists today. Do not invent iOS semantic colours, type scales or component measurements: any
  section whose content is a milestone 4 deliverable says so in one sentence and stops.

---

# Phase A — infrastructure

Run by the controller, in order, in the main checkout. Not subagent work: each step touches the maintainer's accounts.
Each step ends by reading the resource back and pasting the result into the ledger.

Spec §17 lists these as "actions only the user can take"; the user authorised them on 2026-09-03 with the words "setup
everything: github repo, vercel and etc you have access to everything even assigning the domain to the project. We can
start as a private repo and switch to public once we are ready".

**The private-first decision resolves the parked `docs/research` question.** The M1a final reviewer recommended holding
`docs/research/` back until `SECURITY.md` and the policy pages existed, because it publishes 287 feed URLs with piracy
assertions about named third parties. A private repository publishes nothing, and Task B5 writes `SECURITY.md` with the
takedown path. `docs/research/` therefore stays where it is, and the question closes when the repository flips to public
— which is the user's call, not this milestone's.

### A1: the repository

- [ ] Create `STiXzoOR/altshelf` **private**, MIT, no auto-init:
      `gh repo create STiXzoOR/altshelf --private --description "An App Store-style hub over every public AltStore source." --disable-wiki`
- [ ] Add the remote as SSH and push: `git remote add origin git@github.com:STiXzoOR/altshelf.git`,
      `git push -u origin main`. SSH is required — the `gh` token lacks the `workflow` scope, so an HTTPS push of
      `.github/workflows/**` is rejected.
- [ ] Set topics: `altstore`, `sideloading`, `ios`, `nextjs`, `monorepo`, `app-store`.
- [ ] Verify: `gh repo view STiXzoOR/altshelf --json name,visibility,defaultBranchRef` and
      `git log origin/main     --oneline -1` equals `e792b1f`.

### A2: branch protection

- [ ] Apply the merge settings, which work on every plan:
      `gh api -X PATCH repos/STiXzoOR/altshelf --field allow_squash_merge=true --field allow_merge_commit=false --field allow_rebase_merge=false --field delete_branch_on_merge=true`
- [ ] Apply a ruleset on `main`: require a pull request, require the `check` status check, require linear history, block
      force pushes.
- [ ] Branch protection and rulesets on a **private** repository need a paid GitHub plan. If the API returns 403 with
      "Upgrade to GitHub Pro", record it in the ledger, keep the merge settings (those applied), and re-run this step
      when the repository flips to public. Do not upgrade the account.

### A3: the Vercel project

- [ ] `vercel link --yes --project altshelf` in the repository root, then set the project's **root directory** to
      `apps/web` and its framework to Next.js.
- [ ] Connect the Git integration to `STiXzoOR/altshelf`, production branch `main`, so every pull request gets a preview
      and `main` is production (spec §3.6: "No deploy step in Actions").
- [ ] Confirm the build settings inherit the monorepo: install command `pnpm install --frozen-lockfile`, build command
      `pnpm turbo run build --filter=@altshelf/web`, Node 24.
- [ ] Verify: trigger a deployment and confirm it renders the M1a shell page — a heading, one line of copy and one
      shadcn button in Luma. That is the spec's milestone 1 acceptance criterion "a preview URL renders a page with one
      shadcn button in Luma".

### A4: the domain

- [ ] `altshelf.app` is already registered in the account (Vercel registrar, Vercel nameservers, expires 2027-09-02).
      Attach it to the project: `vercel domains add altshelf.app altshelf` (or `vercel alias`), plus `www.altshelf.app`
      as a redirect to the apex.
- [ ] Verify: `vercel domains inspect altshelf.app` shows the project and a valid certificate, and the apex serves the
      shell page over HTTPS.

### A5: Neon

- [ ] Provision Postgres through the Vercel Marketplace on the project: `vercel integration add neon`. The CLI may
      require an interactive terminal for `accept-terms`; if it does, stop and ask the user to run it with a `!` prefix
      rather than forcing it.
- [ ] Verify: `DATABASE_URL` (and Neon's pooled variant) appear in the project's environment for all three targets.
      Nothing consumes them until milestone 3 — this step exists so milestone 3 starts unblocked.

### A6: repository secrets

- [ ] `TURBO_TOKEN` (secret) and `TURBO_TEAM` (variable) for the remote cache used by `ci.yml`.
- [ ] `NPM_TOKEN` for `release.yml`. Nothing publishes until milestone 2 restores the `tsdown` build to `@altshelf/core`
      and `@altshelf/cli`; set it now only if an npm automation token exists, otherwise record it as pending and let
      Task B1's release gate keep publishing inert.

### A7: the GitHub App — deferred, with the reason

- [ ] **Do not create it in this milestone.** Spec §17.4 asks for an "AltShelf Bot" App, but a GitHub App can only be
      created through the browser manifest flow, and nothing in milestone 1 consumes it: its first consumers are the
      submission flow (milestone 6) and the STiX workflows (milestone 7). Record the deferral in the ledger with this
      reason and add it to milestone 6's brief.

---

# Phase B — repository content

Subagent-driven. One fresh implementer per task, a different reviewer per task, TDD throughout.

## File structure

| File                                                        | Responsibility                                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `CONTEXT.md`                                                | The domain vocabulary. One definition per term, no procedure.                                     |
| `AGENTS.md` (root)                                          | Identity, command table, workspace routing table, the twelve workspace rules, the pattern index.  |
| `packages/*/AGENTS.md`, `apps/web/AGENTS.md`                | Per-workspace five-part file; extends the root, never duplicates it.                              |
| `CLAUDE.md`                                                 | Symlink to `AGENTS.md`.                                                                           |
| `CONTRIBUTING.md`                                           | Five-minute setup, how to add a source / a component, the corpus, the `check` gate.               |
| `CODE_OF_CONDUCT.md`                                        | Contributor Covenant 2.1, verbatim, with the contact address filled in.                           |
| `SECURITY.md`                                               | Reporting address, disclosure window, takedown process.                                           |
| `docs/patterns/*.md`                                        | Nine imperative rule files with GOOD/BAD pairs cited from real files.                             |
| `docs/adr/0000-template.md`, `docs/adr/NNNN-*.md`           | One ADR per spec §0 decision row.                                                                 |
| `docs/security/pnpm-audit-notes.md`                         | Standing notes on advisories the lockfile carries.                                                |
| `docs/ui-drift/`                                            | The shadcn drift ledger (spec §8.1).                                                              |
| `.github/*`                                                 | `PULL_REQUEST_TEMPLATE.md`, `SUPPORT.md`, `FUNDING.yml`, four issue forms.                        |
| `DESIGN.md`                                                 | Generated frontmatter + hand-written body (spec §8.5). Skeleton in this milestone.                |
| `packages/ui/scripts/design-md.ts`                          | Reads `globals.css`, rewrites `DESIGN.md` frontmatter, writes `tokens.dtcg.json` and `brand.css`. |
| `packages/ui/tokens.dtcg.json`, `apps/web/public/brand.css` | Generated, committed, drift-tested.                                                               |
| `apps/web/__tests__/conventions/*.test.ts`                  | The tests that make each document set enforceable.                                                |

## Interfaces between tasks

- Task B2 creates `docs/adr/` and its numbering; Task B4's root `AGENTS.md` links the index it produces.
- Task B3 creates `docs/patterns/` with exactly the nine filenames the spec names; Task B4's pattern index is asserted
  equal to that directory listing, so B4 must run after B3.
- Task B6 exports
  `syncDesignMd(options: { cssPath: string; designMdPath: string; dtcgPath: string; brandCssPath: string }): Promise<{ changed: string[] }>`
  from `packages/ui/scripts/design-md.ts`; Task B7 calls it from the `design:sync` script and from the drift test.

---

### Task B1: release shape, cooldown pruning and the changeset gate

Closes the M1a residuals that are now due, and makes the spec's milestone 1 acceptance criterion "a changeset-less
change to `core` is rejected" actually able to fire.

**Why it currently cannot fire:** `.changeset/config.json` has `ignore: ["@altshelf/core", "@altshelf/cli"]`. Every
other workspace is `private`, and `privatePackages.version` is `false`. So `changeset status` has nothing to enforce and
passes unconditionally. M1a set `ignore` to stop an empty changeset opening a no-op release pull request while those two
packages still have no build. The fix is to move the guard from _versioning_ to _publishing_: unignore the packages so
the gate enforces, and drop `publish` from `changesets/action` until milestone 2 restores `tsdown`.

**Files:**

- Modify: `.changeset/config.json`
- Modify: `.github/workflows/release.yml`
- Modify: `.github/workflows/lighthouse.yml`
- Modify: `pnpm-workspace.yaml`
- Modify: `apps/web/package.json` (declare `yaml`)
- Create: `apps/web/__tests__/conventions/release-shape.test.ts`

**Interfaces:**

- Consumes: nothing from earlier tasks.
- Produces: `yaml` declared as `"yaml": "catalog:"` in `apps/web` devDependencies. **This task is the first consumer** —
  `yaml` sits in the catalog at 2.9.0 but no workspace declares it, so it is not linked and
  `import { parse } from 'yaml'` fails to resolve. Every later conventions test that parses a workflow or an issue form
  relies on this declaration. Add it in Step 3 and re-run `pnpm install` before Step 5.

- [ ] **Step 1: Write the failing test**

```ts
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')

describe('release shape', () => {
  it('does not ignore the two published packages, so a changeset-less change to them is rejected', () => {
    const config = JSON.parse(read('.changeset/config.json'))
    expect(config.ignore).toEqual([])
  })

  it('opens a version pull request but publishes nothing until core and cli have a build', () => {
    const release = parse(read('.github/workflows/release.yml'))
    const step = release.jobs.changesets.steps.find((s: { uses?: string }) => s.uses?.startsWith('changesets/action'))
    expect(step.with.version).toBe('pnpm changeset version')
    expect(step.with).not.toHaveProperty('publish')
  })

  it('pins the Lighthouse CLI in one place only', () => {
    const workspace = parse(read('pnpm-workspace.yaml'))
    const lighthouse = parse(read('.github/workflows/lighthouse.yml'))
    const run = lighthouse.jobs.lhci.steps.at(-1).run as string
    expect(workspace.catalog['@lhci/cli']).toBeTypeOf('string')
    expect(run).not.toMatch(/@lhci\/cli@\d/)
  })

  it('carries no dependency cooldown exception past its stated date', () => {
    const workspace = parse(read('pnpm-workspace.yaml')) as { minimumReleaseAgeExclude?: string[] }
    const dated = (workspace.minimumReleaseAgeExclude ?? []).filter((entry) => /@\d+\.\d+\.\d+$/.test(entry))
    expect(dated).toEqual([])
  })
})
```

- [ ] **Step 2: Run it and watch all four fail**

Run: `pnpm --filter @altshelf/web exec vitest run __tests__/conventions/release-shape.test.ts` Expected: FAIL — `ignore`
has two entries, the action has a `publish` key, the workflow pins `@lhci/cli@0.15.1`, and fourteen dated entries
remain.

- [ ] **Step 3: Make the four changes**

1. `.changeset/config.json`: `"ignore": []`.
2. `.github/workflows/release.yml`: delete the `publish: pnpm changeset publish` line and the `NPM_TOKEN` and
   `NPM_CONFIG_PROVENANCE` env entries, and add a comment above the step:
   `# Publishing returns in milestone 2, once tsdown builds @altshelf/core and @altshelf/cli. Until then this only opens the version pull request.`
3. `.github/workflows/lighthouse.yml`: replace `pnpm dlx @lhci/cli@0.15.1 autorun` with `pnpm exec lhci autorun`, and
   confirm `@lhci/cli` stays in the catalog and in the root manifest's `devDependencies` as `catalog:`.
4. `pnpm-workspace.yaml`: delete all fourteen dated `minimumReleaseAgeExclude` entries and the two comment lines
   introducing them. Keep the six permanent entries (`@altshelf/*`, `@types/*`, `oxlint`, `oxfmt`, `oxlint-tsgolint`,
   `shadcn`).
5. `apps/web/package.json`: add `"yaml": "catalog:"` to `devDependencies`, then `pnpm install`. Without it the test
   above cannot import `yaml`.

- [ ] **Step 4: Prove the lockfile still resolves without the exceptions**

Run: `pnpm install --frozen-lockfile` Expected: PASS with no cooldown violation. All fourteen packages published
2026-09-02 and the cooldown is one day. If any package is still inside the window, keep only that entry, update its
comment to the correct date, and adjust the test to allow entries dated in the future rather than deleting the
assertion.

- [ ] **Step 5: Run the test and the gate**

Run:
`pnpm --filter @altshelf/web exec vitest run __tests__/conventions/release-shape.test.ts && pnpm check && pnpm exec knip`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add .changeset/config.json .github/workflows/release.yml .github/workflows/lighthouse.yml pnpm-workspace.yaml pnpm-lock.yaml apps/web/__tests__/conventions/release-shape.test.ts
git commit -m "fix(ci): the changeset gate can fire, and the cooldown and Lighthouse pins are gone"
```

---

### Task B2: CONTEXT.md and the decision record

**Files:**

- Create: `CONTEXT.md`
- Create: `docs/adr/0000-template.md`
- Create: `docs/adr/0001-…` through `docs/adr/0026-…`, one per row of spec §0
- Create: `apps/web/__tests__/conventions/adr.test.ts`

**Interfaces:**

- Consumes: nothing.
- Produces: `docs/adr/` with zero-padded four-digit filenames `NNNN-kebab-title.md`, each with YAML frontmatter
  `{ title, status, date, decision, spec }`. Task B4 links this directory from the root `AGENTS.md`.

- [ ] **Step 1: Write the failing test**

```ts
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const adrDir = join(root, 'docs/adr')

const decisionRows = () => {
  const spec = readFileSync(join(root, 'docs/specs/2026-09-02-altshelf-design.md'), 'utf8')
  const section = spec.slice(spec.indexOf('## 0. Decisions'), spec.indexOf('## 1. Purpose'))
  return section
    .split('\n')
    .filter((line) => line.startsWith('| ') && !line.startsWith('| ---') && !line.includes('| Decision '))
    .map((line) => line.split('|')[1].trim())
}

const records = () => readdirSync(adrDir).filter((f) => /^\d{4}-/.test(f) && f !== '0000-template.md')

describe('architecture decision records', () => {
  it('has one record per decision in spec section 0', () => {
    expect(records()).toHaveLength(decisionRows().length)
  })

  it('numbers them contiguously from 0001', () => {
    const numbers = records()
      .map((f) => Number(f.slice(0, 4)))
      .sort((a, b) => a - b)
    expect(numbers).toEqual(numbers.map((_, i) => i + 1))
  })

  it('gives every record the template frontmatter, a spec anchor and the three headings', () => {
    for (const file of records()) {
      const body = readFileSync(join(adrDir, file), 'utf8')
      expect(body, file).toMatch(/^---\n/)
      for (const key of ['title:', 'status:', 'date:', 'decision:', 'spec:']) expect(body, file).toContain(key)
      expect(body, file).toContain('docs/specs/2026-09-02-altshelf-design.md')
      for (const heading of ['## Context', '## Decision', '## Consequences']) expect(body, file).toContain(heading)
    }
  })

  it('defines every term the spec calls domain vocabulary', () => {
    const context = readFileSync(join(root, 'CONTEXT.md'), 'utf8').toLowerCase()
    for (const term of ['source', 'feed', 'app', 'listing', 'version', 'kind', 'trust', 'flag', 'origin', 'canonical'])
      expect(context).toContain(`## ${term}`)
  })
})
```

- [ ] **Step 2: Run it and watch it fail**

Run: `pnpm --filter @altshelf/web exec vitest run __tests__/conventions/adr.test.ts` Expected: FAIL with ENOENT on
`docs/adr`.

- [ ] **Step 3: Write `CONTEXT.md`**

Spec §3.5 names the ten terms: source, feed, app, listing, version, kind, trust, flag, origin, canonical. One `##`
heading per term, two to four sentences each, drawn from spec §2 (ecosystem facts), §4 (`@altshelf/core`) and §5
(registry). Definitions only — no procedure, no code. Add a short preamble saying that this file is the vocabulary the
rest of the repository and its agents use, and that a term used in code must appear here.

- [ ] **Step 4: Write `docs/adr/0000-template.md`**

```markdown
---
title: <the decision, as a noun phrase>
status: accepted
date: 2026-09-02
decision: <one sentence: what was chosen>
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

<What was true when the choice was made. Facts, constraints, what else was on the table.>

## Decision

<What was chosen, stated as a rule the repository follows.>

## Consequences

<What this makes easy, what it makes hard, and what enforces it — a lint rule, a test, a config.>
```

- [ ] **Step 5: Write the twenty-six records**

One per row of spec §0, in table order, `0001` to `0026`. Each record's `decision:` is the row's Choice column
compressed to one sentence; `## Context` and `## Consequences` expand the Why column with what the built repository now
shows. Where a decision is enforced by something concrete, name it in `## Consequences`: the Modules record names
`lint/altshelf-style.mjs` `no-index-files` and its test; Primitive library and shadcn style name `no-radix` and
`no-lucide`; Dependency alignment names the catalog in `pnpm-workspace.yaml`; Component gallery names
`apps/web/.storybook/`; Design system document names Task B6's drift test. Status is `accepted` and date `2026-09-02`
for all twenty-six — they were made in one conversation on that day.

- [ ] **Step 6: Run the test**

Run: `pnpm --filter @altshelf/web exec vitest run __tests__/conventions/adr.test.ts` Expected: PASS, four tests.

- [ ] **Step 7: Format, gate and commit**

```bash
pnpm exec oxfmt CONTEXT.md docs/adr apps/web/__tests__/conventions/adr.test.ts
pnpm check
git add CONTEXT.md docs/adr apps/web/__tests__/conventions/adr.test.ts
git commit -m "docs: the domain vocabulary and one decision record per choice in the spec"
```

---

### Task B3: docs/patterns, the security notes and the drift ledger

**Files:**

- Create: `docs/patterns/index-files.md`, `components.md`, `design-system.md`, `data.md`, `forms.md`, `testing.md`,
  `feeds.md`, `registry.md`, `storefront-parity.md`
- Create: `docs/security/pnpm-audit-notes.md`
- Create: `docs/ui-drift/README.md`
- Create: `apps/web/__tests__/conventions/patterns.test.ts`

**Interfaces:**

- Consumes: nothing.
- Produces: the nine pattern filenames above. Task B4 asserts the root `AGENTS.md` pattern index equals this listing.

**Note on honesty:** spec §3.5 requires GOOD and BAD pairs "cited from real files". Five of the nine describe subsystems
that do not exist yet (`data.md`, `forms.md`, `feeds.md`, `registry.md`, `storefront-parity.md`). For those, write the
rule and the GOOD/BAD pair as code, and cite the **spec section** that mandates it instead of a file path. Do not invent
a repository path. The test below enforces exactly that: every path a pattern cites must exist.

- [ ] **Step 1: Write the failing test**

```ts
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const patternsDir = join(root, 'docs/patterns')

const EXPECTED = [
  'components.md',
  'data.md',
  'design-system.md',
  'feeds.md',
  'forms.md',
  'index-files.md',
  'registry.md',
  'storefront-parity.md',
  'testing.md'
]

describe('docs/patterns', () => {
  it('holds exactly the files the spec names', () => {
    expect(readdirSync(patternsDir).sort()).toEqual(EXPECTED)
  })

  it('states every rule as a GOOD and BAD pair', () => {
    for (const file of EXPECTED) {
      const body = readFileSync(join(patternsDir, file), 'utf8')
      expect(body, file).toContain('### GOOD')
      expect(body, file).toContain('### BAD')
    }
  })

  it('cites no repository path that does not exist', () => {
    for (const file of EXPECTED) {
      const body = readFileSync(join(patternsDir, file), 'utf8')
      const cited = body.match(/`((?:apps|packages|tooling|lint|docs)\/[\w./-]+)`/g) ?? []
      for (const raw of cited) {
        const path = raw.slice(1, -1)
        expect(existsSync(join(root, path)), `${file} cites ${path}`).toBe(true)
      }
    }
  })

  it('documents the catalog-check suppression', () => {
    const body = readFileSync(join(patternsDir, 'testing.md'), 'utf8')
    expect(body).toContain('knip')
    expect(body).toContain('catalog')
  })
})
```

- [ ] **Step 2: Run it and watch it fail**

Run: `pnpm --filter @altshelf/web exec vitest run __tests__/conventions/patterns.test.ts` Expected: FAIL with ENOENT on
`docs/patterns`.

- [ ] **Step 3: Write the nine pattern files**

Each opens with one sentence saying when it is read, then imperative rules, each rule a `### GOOD` / `### BAD` pair.
Contents per spec §3.5:

- `index-files.md` — the barrel ban and its reasons (tree shaking, code splitting, phone performance). Cite
  `lint/altshelf-style.mjs` and `lint/__tests__`. GOOD: a per-module `exports` map entry and a deep import. BAD: an
  `index.ts` re-exporting a directory.
- `components.md` — Base UI and shadcn, Tailwind, `cn()`, `data-slot`, React 19. Cite `packages/ui/src` and
  `packages/ui/components.json`. Include the Lucide and Radix bans with the rule names.
- `design-system.md` — tokens are `globals.css` (canonical), `DESIGN.md` is generated from it, never hand-edit
  frontmatter, the drift ledger. Cite `packages/ui/src/styles/globals.css` and `docs/ui-drift`. The M8 measurements are
  a milestone 4 deliverable: say so, do not invent values.
- `data.md` — server-first, `use cache`, cache tags, the repository interface. Cite spec §7 for the rules.
- `forms.md` — react-hook-form with zod through shadcn `Field`. Cite spec §10.
- `testing.md` — vitest, MSW `setupServer` (never mock `fetch`), Testing Library, `__tests__/` mirrors the source tree,
  `__e2e-tests__/` for Playwright, `maxWorkers` capped at 3 and why. Cite `tooling/vitest` and `apps/web/__e2e-tests__`.
  **Also** document the knip catalog suppression: `knip.json` sets `"exclude": ["catalog"]` so forward-pinned catalog
  entries are not reported as unused, and `ignoreDependencies` lists the packages consumed only by config files. This
  closes the M1a deferred minor from task 12.
- `feeds.md` — parser variants and how to add one. Cite spec §4 and
  `docs/research/2026-09-02-source-landscape/report.md` section 3 for the observed variance.
- `registry.md` — fields, trust, flags, the review checklist. Cite spec §5.
- `storefront-parity.md` — how parity screenshots are taken and compared, the 0.5 % threshold, the 8 widths × 2 schemes.
  Cite spec §15.

- [ ] **Step 4: Write `docs/security/pnpm-audit-notes.md` and `docs/ui-drift/README.md`**

`pnpm-audit-notes.md`: what `pnpm audit` in CI means (informational, spec §12), the standing entries the lockfile
carries today with the reason each is accepted, and the rule that an entry is added here rather than suppressed
silently. Run `pnpm audit --json` first and write down what it actually reports; if it reports nothing, say so and
record the date.

`docs/ui-drift/README.md`: the shadcn drift ledger per spec §8.1 — what `pnpm ui:diff` reports, how a drift entry is
recorded when a component is intentionally changed away from the upstream registry, and that
`packages/ui/.shadcn-baseline.json` is the baseline the diff runs against.

- [ ] **Step 5: Run the test**

Run: `pnpm --filter @altshelf/web exec vitest run __tests__/conventions/patterns.test.ts` Expected: PASS, four tests.

- [ ] **Step 6: Format, gate and commit**

```bash
pnpm exec oxfmt docs/patterns docs/security docs/ui-drift apps/web/__tests__/conventions/patterns.test.ts
pnpm check
git add docs/patterns docs/security docs/ui-drift apps/web/__tests__/conventions/patterns.test.ts
git commit -m "docs: the pattern rules, the audit notes and the shadcn drift ledger"
```

---

### Task B4: AGENTS.md at the root and in every workspace

**Files:**

- Create: `AGENTS.md`, `CLAUDE.md` (symlink), `apps/web/AGENTS.md`, `packages/ui/AGENTS.md`, `packages/core/AGENTS.md`,
  `packages/cli/AGENTS.md`, `packages/db/AGENTS.md`, `packages/indexer/AGENTS.md`, `packages/registry/AGENTS.md`
- Create: `apps/web/__tests__/conventions/agents.test.ts`

**Interfaces:**

- Consumes: `docs/patterns/` from Task B3 (the root file's pattern index must equal that listing) and `docs/adr/` from
  Task B2.
- Produces: nothing later tasks import.

**Reminder:** `**/AGENTS.md` and `**/CLAUDE.md` are in oxfmt's `ignorePatterns`. Do not run the formatter over them and
do not expect 120-column reflow.

- [ ] **Step 1: Write the failing test**

```ts
import { lstatSync, readdirSync, readFileSync, readlinkSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const WORKSPACES = [
  'apps/web',
  'packages/ui',
  'packages/core',
  'packages/cli',
  'packages/db',
  'packages/indexer',
  'packages/registry'
]
const PARTS = ['## Identity', '## Public surface', '## When to use', '## Before building', '## Anti-patterns']

describe('AGENTS.md', () => {
  it('exists in every workspace in the five-part shape', () => {
    for (const workspace of WORKSPACES) {
      const body = readFileSync(join(root, workspace, 'AGENTS.md'), 'utf8')
      for (const part of PARTS) expect(body, workspace).toContain(part)
      expect(body, workspace).toMatch(/is not\b/)
    }
  })

  it('symlinks CLAUDE.md to AGENTS.md', () => {
    expect(lstatSync(join(root, 'CLAUDE.md')).isSymbolicLink()).toBe(true)
    expect(readlinkSync(join(root, 'CLAUDE.md'))).toBe('AGENTS.md')
  })

  it('indexes every pattern file from the root, and nothing that does not exist', () => {
    const rootAgents = readFileSync(join(root, 'AGENTS.md'), 'utf8')
    const files = readdirSync(join(root, 'docs/patterns')).sort()
    for (const file of files) expect(rootAgents).toContain(`docs/patterns/${file}`)
    const linked = [...rootAgents.matchAll(/docs\/patterns\/([\w-]+\.md)/g)].map((m) => m[1])
    expect([...new Set(linked)].sort()).toEqual(files)
  })

  it('routes every workspace and names DESIGN.md and CONTEXT.md as required reading', () => {
    const rootAgents = readFileSync(join(root, 'AGENTS.md'), 'utf8')
    for (const workspace of WORKSPACES) expect(rootAgents).toContain(workspace)
    expect(rootAgents).toContain('DESIGN.md')
    expect(rootAgents).toContain('CONTEXT.md')
  })

  it('states the twelve workspace rules as a numbered list', () => {
    const rootAgents = readFileSync(join(root, 'AGENTS.md'), 'utf8')
    const section = rootAgents.slice(rootAgents.indexOf('## Workspace rules'))
    expect([...section.matchAll(/^\d+\. /gm)].length).toBeGreaterThanOrEqual(12)
  })
})
```

- [ ] **Step 2: Run it and watch it fail**

Run: `pnpm --filter @altshelf/web exec vitest run __tests__/conventions/agents.test.ts` Expected: FAIL with ENOENT on
`apps/web/AGENTS.md`.

- [ ] **Step 3: Write the root `AGENTS.md`**

Spec §3.5. Sections, in order: the five-part shape (`## Identity`, `## Public surface`, `## When to use`,
`## Before building`, `## Anti-patterns`) describing the monorepo itself, then the root-only additions:

- `## Commands` — a table of every script in the root `package.json` with one line on when to run it. The gate is
  `pnpm check`.
- `## Workspaces` — a routing table: workspace, what lives there, its `AGENTS.md`.
- `## Workspace rules` — a numbered list of at least twelve. Draw them from the Global Constraints of this plan and spec
  §3: no barrel files; no Lucide; no Radix or vaul; catalog-only versions; deep imports through `exports`; tests in
  `__tests__/` mirrors; vitest and `vi.*` only; Conventional Commits with the enumerated scopes; a changeset for any
  change to a published package; `globals.css` is the token source and `DESIGN.md` frontmatter is generated; nothing
  technical on screen (spec §8.5 Copy and voice); never commit a local path or home directory.
- `## Patterns` — a link to each of the nine files in `docs/patterns/`, one line each on what it covers.
- `## Reading order` — `CONTEXT.md` for vocabulary, `DESIGN.md` before any interface work, `docs/adr/` for why, the spec
  for the contract.

- [ ] **Step 4: Write the seven workspace files**

Each in the five-part shape, each stating what the package **is not** in its identity paragraph, each describing its
`exports` map in prose under `## Public surface`, and each extending the root rules without repeating them. For the five
skeleton packages (`core`, `cli`, `db`, `indexer`, `registry`), `## Public surface` says the map is declared and the
source lands in the milestone named in spec §16, and `## Before building` points at the spec section that owns it (§4
core, §4 cli, §6 db, §11 indexer, §5 registry).

- [ ] **Step 5: Create the symlink**

```bash
ln -s AGENTS.md CLAUDE.md
```

Verify it is committed as a symlink, not a copy: `git ls-files -s CLAUDE.md` must show mode `120000`.

- [ ] **Step 6: Run the test**

Run: `pnpm --filter @altshelf/web exec vitest run __tests__/conventions/agents.test.ts` Expected: PASS, five tests.

- [ ] **Step 7: Gate and commit**

```bash
pnpm exec oxfmt apps/web/__tests__/conventions/agents.test.ts
pnpm check
git add AGENTS.md CLAUDE.md apps/web/AGENTS.md packages/*/AGENTS.md apps/web/__tests__/conventions/agents.test.ts
git commit -m "docs: AGENTS.md at the root and in every workspace, with CLAUDE.md symlinked"
```

---

### Task B5: community health files and the issue forms

**Files:**

- Create: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`
- Create: `.github/PULL_REQUEST_TEMPLATE.md`, `.github/SUPPORT.md`, `.github/FUNDING.yml`
- Create: `.github/ISSUE_TEMPLATE/bug.yml`, `feature.yml`, `source.yml`, `report.yml`, `config.yml`
- Create: `apps/web/__tests__/conventions/community.test.ts`

**Interfaces:**

- Consumes: nothing.
- Produces: `SECURITY.md` with a `## Takedown` section; spec §9 requires `/about` to quote its contact address in
  milestone 5, and spec §12 requires it to name the reporting address.

- [ ] **Step 1: Write the failing test**

```ts
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')
const form = (name: string) => parse(read(`.github/ISSUE_TEMPLATE/${name}`))
const ids = (f: { body: { id?: string }[] }) => f.body.filter((x) => x.id).map((x) => x.id)

const FORMS = ['bug.yml', 'feature.yml', 'source.yml', 'report.yml']

describe('community health', () => {
  it('ships every root file the spec lists', () => {
    for (const file of ['CONTRIBUTING.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md'])
      expect(read(file).length, file).toBeGreaterThan(200)
  })

  it('covers the four things CONTRIBUTING must explain', () => {
    const body = read('CONTRIBUTING.md')
    expect(body).toContain('pnpm check')
    expect(body).toMatch(/add a source/i)
    expect(body).toMatch(/add a component/i)
    expect(body).toMatch(/corpus/i)
  })

  it('adopts Contributor Covenant 2.1', () => {
    const body = read('CODE_OF_CONDUCT.md')
    expect(body).toContain('Contributor Covenant')
    expect(body).toContain('2.1')
  })

  it('names a reporting address and a takedown path', () => {
    const body = read('SECURITY.md')
    expect(body).toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/)
    expect(body).toContain('## Takedown')
  })

  it('gives every issue form the keys GitHub requires', () => {
    for (const file of FORMS) {
      const f = form(file)
      expect(f.name, file).toBeTypeOf('string')
      expect(f.description, file).toBeTypeOf('string')
      expect(Array.isArray(f.body), file).toBe(true)
      for (const field of f.body) {
        expect(['markdown', 'input', 'textarea', 'dropdown', 'checkboxes'], file).toContain(field.type)
        if (field.type !== 'markdown') expect(field.id, `${file}:${field.type}`).toBeTypeOf('string')
      }
    }
  })

  it('asks the source form for the fields the submit flow will send', () => {
    expect(ids(form('source.yml'))).toEqual(expect.arrayContaining(['url', 'handle', 'relationship', 'notes']))
  })

  it('prefills the report form with a url and an id', () => {
    expect(ids(form('report.yml'))).toEqual(expect.arrayContaining(['url', 'entity-id']))
  })
})
```

- [ ] **Step 2: Run it and watch it fail**

Run: `pnpm --filter @altshelf/web exec vitest run __tests__/conventions/community.test.ts` Expected: FAIL with ENOENT on
`CONTRIBUTING.md`.

- [ ] **Step 3: Write the three root files**

- `CONTRIBUTING.md`, per spec §3.5: a five-minute local setup (clone, `pnpm install`, `pnpm dev`), how to add a source
  (a pull request adding a registry entry — point at `docs/patterns/registry.md` and the `source.yml` form), how to add
  a component (`pnpm ui:add`, stories, `docs/patterns/components.md`), how to run the parser corpus (milestone 2 — say
  so and point at `docs/patterns/feeds.md`), and the `check` gate. Add the lefthook note the M1a ledger asked for: a
  contributor with a global `core.hooksPath` must run `git config --local core.hooksPath .git/hooks` in this checkout,
  or `lefthook install --force`, for the hooks to fire.
- `CODE_OF_CONDUCT.md`: Contributor Covenant 2.1 verbatim, enforcement contact filled in with the same address as
  `SECURITY.md`.
- `SECURITY.md`, per spec §12 and §9: the reporting address, what to report (a vulnerability in the site or the CLI, a
  source that should not be listed), the disclosure window, and a `## Takedown` section stating that AltShelf hosts no
  application binaries, that it links to third-party feeds, and how a rights holder or a source owner requests removal —
  the `report.yml` form or the address, what evidence is needed, and the response target.

**Ask the controller for the contact address before writing it.** Do not invent one and do not use the maintainer's
personal email without being told to; a repository-scoped address is the usual answer.

- [ ] **Step 4: Write the `.github` files**

- `PULL_REQUEST_TEMPLATE.md`: what changed, why, the spec or ADR it implements, a checklist (`pnpm check` passes, a
  changeset if a published package changed, stories updated if a component changed, a `DESIGN.md` regeneration if tokens
  changed).
- `SUPPORT.md`: where questions go (Discussions or issues), what is out of scope (sideloading help for third-party
  apps).
- `FUNDING.yml`: leave the `github:` key with the maintainer's handle only if the controller confirms Sponsors is
  enabled; otherwise write the file with every entry commented out and a one-line note. Do not enable a funding platform
  on the maintainer's behalf.
- `ISSUE_TEMPLATE/config.yml`: `blank_issues_enabled: false` and contact links to Discussions and `SECURITY.md`.
- `bug.yml`, `feature.yml`: conventional forms.
- `source.yml`: the manual "add a source" path, fields `url` (input, required), `handle` (input), `relationship`
  (dropdown: developer, community, found), `notes` (textarea, 500 characters) — the same four fields as the submit form
  in spec §10, so the form and the action stay interchangeable.
- `report.yml`: report a source or an app, fields `url`, `entity-id`, `reason` (dropdown), `details` (textarea).

- [ ] **Step 5: Run the test**

Run: `pnpm --filter @altshelf/web exec vitest run __tests__/conventions/community.test.ts` Expected: PASS, seven tests.

- [ ] **Step 6: Gate and commit**

```bash
pnpm exec oxfmt CONTRIBUTING.md CODE_OF_CONDUCT.md SECURITY.md .github apps/web/__tests__/conventions/community.test.ts
pnpm check
git add CONTRIBUTING.md CODE_OF_CONDUCT.md SECURITY.md .github apps/web/__tests__/conventions/community.test.ts
git commit -m "docs: contributing, conduct, security and the four issue forms"
```

---

### Task B6: the DESIGN.md generator and skeleton

**Files:**

- Create: `packages/ui/scripts/design-md.ts`
- Create: `DESIGN.md`
- Create: `packages/ui/tokens.dtcg.json`, `apps/web/public/brand.css`
- Create: `packages/ui/__tests__/scripts/design-md.test.ts`
- Modify: `packages/ui/package.json` (a `design:sync` script), root `package.json` (a `design:sync` passthrough),
  `knip.json` if the script needs an entry

**Interfaces:**

- Consumes: nothing.
- Produces:
  `export async function syncDesignMd(options: { cssPath: string; designMdPath: string; dtcgPath: string; brandCssPath: string }): Promise<{ changed: string[] }>`
  — reads the CSS, rewrites the `DESIGN.md` frontmatter block in place, writes the DTCG file and `brand.css`, and
  returns the repository-relative paths whose content changed. Task B7 calls it.

**Scope:** spec §16 asks milestone 1 for "a `DESIGN.md` skeleton with the generator and lint wired". The full body — the
M8 measurements, both type scales, component anatomy — is milestone 4. Generate the frontmatter from the `globals.css`
that exists today (shadcn Luma defaults) and write the body sections that are knowable now. Every section whose content
is milestone 4's says so in one sentence and stops.

- [ ] **Step 1: Write the failing test**

```ts
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'

import { syncDesignMd } from '../../scripts/design-md'

const root = join(import.meta.dirname, '../../../..')
const paths = {
  cssPath: join(root, 'packages/ui/src/styles/globals.css'),
  designMdPath: join(root, 'DESIGN.md'),
  dtcgPath: join(root, 'packages/ui/tokens.dtcg.json'),
  brandCssPath: join(root, 'apps/web/public/brand.css')
}

const frontmatter = (body: string) => parse(body.slice(4, body.indexOf('\n---', 4)))

describe('design.md sync', () => {
  it('writes frontmatter with the name and every token group', () => {
    const meta = frontmatter(readFileSync(paths.designMdPath, 'utf8'))
    expect(meta.name).toBe('AltShelf')
    expect(meta.description).toBeTypeOf('string')
    for (const group of ['colors', 'typography', 'spacing', 'rounded']) expect(meta).toHaveProperty(group)
  })

  it('takes every colour from globals.css and never from anywhere else', () => {
    const css = readFileSync(paths.cssPath, 'utf8')
    const meta = frontmatter(readFileSync(paths.designMdPath, 'utf8'))
    for (const [name, value] of Object.entries(meta.colors as Record<string, string>))
      expect(css, name).toContain(String(value))
  })

  it('is committed exactly as the generator produces it', async () => {
    const before = {
      design: readFileSync(paths.designMdPath, 'utf8'),
      dtcg: readFileSync(paths.dtcgPath, 'utf8'),
      brand: readFileSync(paths.brandCssPath, 'utf8')
    }
    const { changed } = await syncDesignMd(paths)
    expect(changed, 'run `pnpm design:sync` and commit the result').toEqual([])
    expect(readFileSync(paths.designMdPath, 'utf8')).toBe(before.design)
    expect(readFileSync(paths.dtcgPath, 'utf8')).toBe(before.dtcg)
    expect(readFileSync(paths.brandCssPath, 'utf8')).toBe(before.brand)
  })

  it('keeps the hand-written body when the frontmatter is regenerated', async () => {
    const body = readFileSync(paths.designMdPath, 'utf8')
    for (const heading of ['## Overview', '## Colors', '## Typography', '## Layout', '## Anti-patterns'])
      expect(body).toContain(heading)
    await syncDesignMd(paths)
    expect(readFileSync(paths.designMdPath, 'utf8')).toContain('## Anti-patterns')
  })

  it('emits both schemes into brand.css', () => {
    const brand = readFileSync(paths.brandCssPath, 'utf8')
    expect(brand).toContain(':root')
    expect(brand).toContain('.dark')
  })
})
```

- [ ] **Step 2: Run it and watch it fail**

Run: `pnpm --filter @altshelf/ui exec vitest run __tests__/scripts/design-md.test.ts` Expected: FAIL — the module does
not resolve.

- [ ] **Step 3: Write `packages/ui/scripts/design-md.ts`**

The module parses `globals.css` for the `:root` and `.dark` custom-property blocks and the `@theme inline` block, then:

- builds the `colors` map from the `:root` declarations whose names match the shadcn semantic set spec §8.5 lists
  (background, foreground, card, muted, accent, border, ring, primary, destructive) plus any AltShelf key colour
  present, keyed by the shadcn name, valued with the literal from the CSS;
- builds `rounded` from the `--radius-*` entries in `@theme inline`, resolving `calc(var(--radius) * n)` against the
  `--radius` literal;
- builds `typography` from the `--font-*` entries, one entry per family present. **The two M8 scales are milestone 4**:
  emit only what `globals.css` declares today and no invented sizes;
- builds `spacing` from the 4-based scale the CSS declares, or an empty map with a comment if it declares none;
- rewrites only the frontmatter block of `DESIGN.md`, byte-for-byte preserving everything after the closing `---`;
- writes `tokens.dtcg.json` by shelling `design.md export --format dtcg` on the freshly written file, or by emitting the
  DTCG shape directly if the CLI is unavailable in the sandbox — assert whichever path is taken with a test;
- writes `brand.css` as `:root { … }` and `.dark { … }` blocks of the same custom properties, standalone, with a
  generated-file header comment naming this script.

The function is idempotent: running it twice changes nothing. `changed` is empty when every output already matches.

- [ ] **Step 4: Write the `DESIGN.md` body**

Spec §8.5's section order: Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Motion, Components, Copy and
voice, Composition, Anti-patterns, Do's and Don'ts.

Write real content now for: **Overview** (App Store on desktop, AltStore on phones, Luma's softness, one key colour, the
STiX source as an example of a source brand inside the shelf), **Copy and voice** (sentence case; the App Store
vocabulary Get, Add, Share, What's New, Information; nothing technical on screen — no bundle ids, file names, JSON,
hashes or build numbers), and **Anti-patterns** (the numbered list from spec §8.5: cards inside cards, a second accent,
arbitrary Tailwind values, Lucide or Radix, gradients or glass on every surface, a centred dialog on a phone, a sheet
without the iOS curve, tinted text without `readableTint`, an image without `sizes`, an identifier on screen).

For **Typography**, **Layout**, **Elevation & Depth**, **Motion** and **Components**, write the heading, one sentence
naming milestone 4 as the owner and spec §8 as the contract, and stop. Do not invent measurements.

- [ ] **Step 5: Generate, then run the test**

Run: `pnpm design:sync && pnpm --filter @altshelf/ui exec vitest run __tests__/scripts/design-md.test.ts` Expected:
PASS, five tests.

- [ ] **Step 6: Prove the file lints**

Run: `pnpm exec design.md lint DESIGN.md` Expected: exit 0. If the linter rejects a heading the spec asked for, follow
the linter — it owns the format — and record the divergence as a ruling.

- [ ] **Step 7: Gate and commit**

```bash
pnpm check && pnpm exec knip
git add DESIGN.md packages/ui/scripts packages/ui/tokens.dtcg.json packages/ui/package.json package.json apps/web/public/brand.css packages/ui/__tests__/scripts/design-md.test.ts knip.json
git commit -m "feat(ui): generate DESIGN.md frontmatter, DTCG tokens and brand.css from globals.css"
```

---

### Task B7: wire design.md into the hook, CI and the build

**Files:**

- Modify: `lefthook.yml`, `.github/workflows/ci.yml`, `apps/web/package.json`, `packages/ui/package.json`, `turbo.json`,
  `.gitignore`
- Create: `apps/web/__tests__/conventions/design-wiring.test.ts`

**Interfaces:**

- Consumes: `syncDesignMd` from Task B6.
- Produces: nothing later tasks import.

- [ ] **Step 1: Write the failing test**

```ts
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { parse } from 'yaml'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')
const read = (p: string) => readFileSync(join(root, p), 'utf8')

describe('design.md wiring', () => {
  it('lints DESIGN.md in the pre-commit hook when it is staged', () => {
    const hooks = parse(read('lefthook.yml'))
    const job = hooks['pre-commit'].jobs.find((j: { name: string }) => j.name === 'design')
    expect(job.glob).toBe('DESIGN.md')
    expect(job.run).toContain('design.md lint')
  })

  it('lints DESIGN.md and diffs it against the base branch in CI', () => {
    const ci = parse(read('.github/workflows/ci.yml'))
    const runs = Object.values(ci.jobs)
      .flatMap((job: { steps: { run?: string }[] }) => job.steps.map((s) => s.run ?? ''))
      .join('\n')
    expect(runs).toContain('design.md lint DESIGN.md')
    expect(runs).toContain('design.md diff')
  })

  it('publishes the design system beside brand.css', () => {
    expect(existsSync(join(root, 'apps/web/public/brand.css'))).toBe(true)
    const web = JSON.parse(read('apps/web/package.json'))
    expect(web.scripts.prebuild, 'prebuild copies DESIGN.md into public/').toContain('DESIGN.md')
    // turbo.json is JSONC — strip the line comments before parsing.
    const turbo = JSON.parse(read('turbo.json').replaceAll(/^\s*\/\/.*$/gm, ''))
    expect(turbo.tasks['@altshelf/web#build'].outputs.join(' ')).toContain('public/design.md')
  })

  it('strips resolvedPaths from the shadcn baseline so the leak grep passes', () => {
    const ui = JSON.parse(read('packages/ui/package.json'))
    expect(ui.scripts['ui:baseline']).toBeTypeOf('string')
    expect(ui.scripts['ui:baseline']).toContain('resolvedPaths')
    expect(read('packages/ui/.shadcn-baseline.json')).not.toContain('resolvedPaths')
  })
})
```

- [ ] **Step 2: Run it and watch all four fail**

Run: `pnpm --filter @altshelf/web exec vitest run __tests__/conventions/design-wiring.test.ts` Expected: FAIL on all
four.

- [ ] **Step 3: Add the lefthook job**

Append to `pre-commit.jobs` in `lefthook.yml`:

```yaml
- name: design
  glob: 'DESIGN.md'
  run: pnpm exec design.md lint {staged_files}
```

- [ ] **Step 4: Add the CI steps**

In `.github/workflows/ci.yml`, after `pnpm exec knip`:

```yaml
- run: pnpm exec design.md lint DESIGN.md
- name: Report token changes when DESIGN.md moves
  if: github.event_name == 'pull_request'
  run: |
    git show origin/${{ github.base_ref }}:DESIGN.md > /tmp/design-base.md 2>/dev/null || exit 0
    pnpm exec design.md diff /tmp/design-base.md DESIGN.md
```

Spec §3.6 also wants the diff posted as a comment when `DESIGN.md` changes. Add that with `actions/github-script`
writing the diff output to the pull request, guarded on the file having changed; grant `pull-requests: write` for that
step only. If the diff command's exit code makes a comment impractical inside the `check` job, split it into a second
job named `design` and add it to the required checks in Phase A2 — record which you chose.

- [ ] **Step 5: Publish the file with the build**

`DESIGN.md` must reach `apps/web/public/design.md` so it serves at `https://altshelf.app/design.md` beside `brand.css`.
Add a `prebuild` copy step in `apps/web/package.json` that copies the root `DESIGN.md` to `public/design.md`, add
`apps/web/public/design.md` to `.gitignore` because it is a build artefact, and add `"public/design.md"` to the
`@altshelf/web#build` task's `outputs` in `turbo.json` so the remote cache carries it. Note `turbo.json` is JSONC with
line comments — keep them.

- [ ] **Step 6: Fix the shadcn baseline**

Add `ui:baseline` to `packages/ui/package.json` so it refreshes `.shadcn-baseline.json` and strips `resolvedPaths` from
the output on every run — that field holds absolute local paths, which the repository forbids. Re-run it and confirm the
committed baseline is clean.

- [ ] **Step 7: Run everything**

Run:
`pnpm --filter @altshelf/web exec vitest run __tests__/conventions && pnpm check && pnpm test && pnpm exec knip && pnpm turbo run build`
Expected: PASS. Then confirm no committed file contains the maintainer's home directory:
`git grep -nI -e "$HOME" -- . | head` returns nothing.

- [ ] **Step 8: Commit**

```bash
git add lefthook.yml .github/workflows/ci.yml apps/web/package.json packages/ui/package.json packages/ui/.shadcn-baseline.json turbo.json .gitignore apps/web/__tests__/conventions/design-wiring.test.ts
git commit -m "ci: design.md lints in the hook and CI, and publishes beside brand.css"
```

---

## Milestone acceptance

Spec §16 milestone 1. All four must hold before this milestone closes:

- [ ] **CI green** on a pull request against the pushed repository — `check`, `e2e` and `lighthouse` all pass.
- [ ] **A preview URL renders a page with one shadcn button in Luma** (Phase A3).
- [ ] **The barrel-ban test passes** — the `lint` workspace's vitest run covers `no-index-files`.
- [ ] **A changeset-less change to `core` is rejected** — after Task B1, push a branch touching
      `packages/core/package.json` with no changeset and confirm the `pnpm changeset status --since=origin/main` step
      fails. Delete the branch afterwards.

## Deferred out of this milestone, with reasons

- **The GitHub App** (spec §17.4) — browser-only creation flow, no consumer before milestone 6. Phase A7.
- **`NPM_TOKEN` and publishing** — milestone 2 restores the `tsdown` build to `@altshelf/core` and `@altshelf/cli`;
  until then `release.yml` opens a version pull request and publishes nothing.
- **The full `DESIGN.md` body** — milestone 4 owns the M8 measurements, both type scales and component anatomy.
- **`passWithNoTests` and `lint/vitest.config.mts` opting out of the shared preset** — the M1a ruling stands: remove per
  package as sources land.
- **`pnpm/action-setup` and `changesets/action` one major behind** — the M1a ruling stands: let Renovate propose it.
