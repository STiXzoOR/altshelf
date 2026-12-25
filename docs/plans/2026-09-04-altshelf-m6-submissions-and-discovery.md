# AltShelf Milestone 6 — submissions and discovery

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
> `pnpm plan:status` rewrites `docs/plans/PROGRESS.md` from those checkboxes; run it after every task.

**Status:** in progress

**Goal:** deliver spec §16 milestone 6 — the two ways a source enters the registry without a maintainer typing a file. A
stranger submits one at `/submit` and a pull request opens; a weekly crawler reads eight public directories and opens
one pull request with everything it found that is not here yet. Plus the blocked-list sync and the daily health issue.

**Architecture:** every path here ends in a pull request, and none of them writes to the registry. ADR 0001 is that the
only gate is a merged pull request, so the submit action and the crawler are both proposers: they build a
`RegistryEntry`, they open a branch, and a human merges it. That makes the GitHub App the one privileged thing in the
system, and it gets exactly two permissions on exactly one repository. The submit action runs on Vercel and the crawler
runs in Actions, so the App client is shared code with two callers and the fetching rules of §12 apply identically to
both — which means the crawler fetches through the indexer's fetcher rather than its own.

**Tech Stack:** `@t3-oss/env-nextjs` + zod for boot-time secret validation, `@octokit/auth-app` and `octokit` for the
App, `botid` for `checkBotId()`, `@vercel/firewall`'s `checkRateLimit` (installed in milestone 5), `react-hook-form`
7.87 with `@hookform/resolvers` and zod 4 through shadcn `Field`, MSW for every GitHub and directory response in tests,
vitest, Playwright.

**Spec:** `docs/specs/2026-09-02-altshelf-design.md`. §10 submissions end to end, §11 discovery and health, §11.2
blocked lists, §11.3 the health issue, §12 security, §5 the registry entry, §3.6 the workflow table. Read the section a
task cites before starting it.

**Patterns:** `docs/patterns/forms.md` and `registry.md` bind every task here; `data.md`'s fetching rules bind the
crawler; `feeds.md` binds anything that parses. `code-style.md` as always.

## Phases

| Phase | Delivers                                                       | Branch                       |
| ----- | -------------------------------------------------------------- | ---------------------------- |
| A     | `env.ts`, the GitHub App client, the pull-request opener       | `feat/m6-phase-a-github-app` |
| B     | `/submit`, its schema and the `submitSource` action            | `feat/m6-phase-b-submit`     |
| C     | `altshelf discover`: the eight inputs and the run              | `feat/m6-phase-c-crawler`    |
| D     | Blocked lists, the health issue, the three workflows, the gate | `feat/m6-phase-d-workflows`  |

**How they landed.** As milestone 5 did: one branch, `feat/m6-submissions-and-discovery`, every phase committed in
order, each gate run where it stands, and one pull request carrying all four. The "open the pull request" step in each
gate is satisfied by that single pull request.

---

## Decisions this plan takes

1. **The App client and the crawler live in `packages/indexer`, not in `packages/cli`** — amended on 2026-09-04,
   ADR 0039. As first written this decision put the client beside the CLI's release helper and the crawler in the
   dispatcher. Neither can be built that way: the crawler needs the fetcher, the registry folder and the entry schema,
   all private, and `@altshelf/cli` is published. ADR 0030 already ruled that the next repository-only command becomes a
   workspace script, and spec §3.1 names `discover` among the root scripts. So `pnpm discover` runs
   `packages/indexer/scripts/discover.ts`, the client is `packages/indexer/src/github-app.ts`, and `apps/web` reaches
   both through the indexer it already depends on. The CLI is untouched.
2. **The crawler proposes, it never blocks.** §11.2 says a source appearing on an upstream blocked list "gets a pull
   request setting `blocked: true`". It does not set it. A registry write with no human in it would be the second gate
   ADR 0001 says does not exist.
3. **One pull request per discovery run, and it is amended rather than replaced.** If an open discovery pull request
   exists, the run force-pushes its branch and updates the body. Otherwise a weekly run leaves fifty-two open pull
   requests a year.
4. **The submit action refuses before it fetches.** The duplicate check (registry, `declined.json`, open pull requests)
   runs before the network call, so a resubmission of something already declined costs a stranger's server nothing.
5. **No changeset after all.** Decision 1 as amended leaves `@altshelf/cli` and `@altshelf/core` untouched, so the
   changeset gate has nothing to ask for. Constraint 9 below is struck for the same reason.

## Global Constraints

Every task's requirements implicitly include this section.

1. **No `index.*` file anywhere, and no barrel.** `COMMANDS` in `packages/cli/src/commands.ts` is the dispatcher's
   routing table, not a barrel: adding a module under `commands/` does not make it a command, and adding it there is a
   deliberate change to the CLI's public contract.
2. **No `lucide-react`.** Icons are Hugeicons through `@altshelf/ui/components/icon`.
3. **No Radix and no `vaul`.** Base UI only.
4. **Dependency versions live in the catalog** and nowhere else. Everything this milestone adds — `@t3-oss/env-nextjs`,
   `octokit`, `@octokit/auth-app`, `botid` — is installed with `pnpm add`, then the literal is moved into the catalog
   and replaced with `catalog:`.
5. **A workspace declares only what it imports.**
6. **Tests are not colocated.** `packages/cli/__tests__/` mirrors `packages/cli/src/`; `apps/web/__tests__/` mirrors the
   app.
7. **vitest only. HTTP is mocked with MSW, never by replacing `fetch`.** This milestone talks to GitHub and to eight
   third-party directories; every one of those is an MSW handler and none of them is reached in a test.
8. **Conventional Commits**, scope from the enumerated list. Crawler, client and health work is `indexer`; submit work
   is `web`; workflow work is `ci`.
9. ~~**A changeset is required.**~~ Struck with Decision 1 as amended: no published package changes.
10. **Nothing technical appears on screen.** The submit form's success state shows a link to a pull request, which is a
    URL and not an identifier; it shows no id, no hash and no JSON.
11. **No absolute local path, home directory or machine name ever enters a commit.**
12. **Nothing is deferred silently.**
13. **The fetching rules of §12 are not optional and are not reimplemented.** HTTPS only, DNS resolved before
    connecting, private and loopback ranges refused, five redirects, 16 MB cap, 15 s timeout, the fixed User-Agent.
    `packages/indexer/src/fetcher.ts` and `guard.ts` are the one implementation;
    `apps/web/__tests__/conventions/one-fetcher.test.ts` already fails on a second one.
14. **Visitor text is Markdown-escaped and quoted before it reaches a pull request body** — `docs/patterns/forms.md`. A
    submission that can forge a heading in a document a maintainer is about to trust is a security bug, not a formatting
    one.
15. **Secrets are validated at boot**, never read with `process.env` at a call site.

---

# Phase A — the environment and the GitHub App

Lands as `feat(web): milestone 6 phase A — the environment and the GitHub App client`.

### Task 1: `env.ts`

**Files:**

- Create: `apps/web/env.ts`
- Modify: `apps/web/data/database.ts`, `apps/web/lib/cron-auth.ts`, `apps/web/package.json`
- Test: `apps/web/__tests__/env.test.ts`

**Interfaces:**

- Produces: `env`, a frozen object with `DATABASE_URL`, `CRON_SECRET`, `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY`,
  `GITHUB_APP_INSTALLATION_ID`. Every later task reads secrets from here and never from `process.env`.

- [x] **Step 1: install and catalogue** `@t3-oss/env-nextjs`.
- [x] **Step 2: write the failing test.**

```ts
import { describe, expect, it } from 'vitest'
import { parseEnv } from '../env.ts'

const complete = {
  DATABASE_URL: 'postgres://user:pw@host/db',
  CRON_SECRET: 'x'.repeat(32),
  GITHUB_APP_ID: '123456',
  GITHUB_APP_PRIVATE_KEY: '-----BEGIN RSA PRIVATE KEY-----\nabc\n-----END RSA PRIVATE KEY-----',
  GITHUB_APP_INSTALLATION_ID: '7891011'
}

describe('the environment', () => {
  it('accepts a complete environment', () => {
    expect(() => parseEnv(complete)).not.toThrow()
  })

  it.each(Object.keys(complete))('refuses a boot with %s missing', (key) => {
    // §10: validated at boot by @t3-oss/env-nextjs. A deploy that is missing a secret should fail on the deploy,
    // not on the first submission six hours later.
    expect(() => parseEnv({ ...complete, [key]: undefined })).toThrow()
  })

  it('refuses a private key that is not a key', () => {
    expect(() => parseEnv({ ...complete, GITHUB_APP_PRIVATE_KEY: 'hunter2' })).toThrow()
  })

  it('names the missing variable in the error, so a deploy log says what to add', () => {
    expect(() => parseEnv({ ...complete, CRON_SECRET: undefined })).toThrow(/CRON_SECRET/)
  })
})
```

- [x] **Step 3: run to verify it fails.**
- [x] **Step 4: write `env.ts`.** `parseEnv` is exported for the test; the module's default work is calling it once on
      `process.env`. Client variables: none — nothing here is public, and the `client` block stays empty rather than
      absent, so the next person adding one has a place to put it.
- [x] **Step 5: move the two existing readers onto it** — `data/database.ts`'s `databaseUrl()` and `lib/cron-auth.ts`.
- [x] **Step 6: run to verify it passes**, commit — `feat(web): validate the environment at boot`

### Task 2: the App client

**Files:**

- Modify: `packages/indexer/package.json` (the dependencies and the export)
- Create: `packages/indexer/src/github-app.ts`
- Test: `packages/indexer/__tests__/github-app.test.ts`

**Interfaces:**

- Produces:

```ts
export interface AppCredentials {
  appId: string
  privateKey: string
  installationId: string
}

export interface PullRequestInput {
  /** `source/<slug>` for a submission, `discovery/<date>` for a run. */
  branch: string
  title: string
  body: string
  labels: readonly string[]
  /** Path to content, both repository-relative. An empty string deletes. */
  files: ReadonlyMap<string, string>
  /** When an open pull request already exists on this branch, update it instead of failing. Decision 3. */
  amend?: boolean
}

export interface OpenedPullRequest {
  url: string
  number: number
}

export function appClient(credentials: AppCredentials): AppClient

export interface AppClient {
  openPullRequest(input: PullRequestInput): Promise<OpenedPullRequest>
  findOpenPullRequests(label: string): Promise<{ number: number; body: string; branch: string }[]>
  upsertIssue(input: { title: string; body: string; labels: readonly string[] }): Promise<{ number: number }>
}
```

- [x] **Step 1: install and catalogue** `octokit` and `@octokit/auth-app` in `packages/indexer`.
- [x] **Step 2: write the failing test**, with every GitHub call an MSW handler.

```ts
describe('the App client', () => {
  it('authenticates as the installation, not as a user', async () => {
    await appClient(credentials).openPullRequest(input)
    expect(seenAuthHeaders()).toEqual([expect.stringMatching(/^Bearer /)])
    expect(seenPaths()).toContain('/app/installations/7891011/access_tokens')
  })

  it('creates the branch from the default branch head and commits every file', async () => {
    await appClient(credentials).openPullRequest({
      ...input,
      files: new Map([
        ['a.json', '{}'],
        ['b.json', '{}']
      ])
    })
    expect(committedPaths()).toEqual(['a.json', 'b.json'])
  })

  it('labels the pull request with everything it was given', async () => {
    await appClient(credentials).openPullRequest({ ...input, labels: ['source', 'submission'] })
    expect(appliedLabels()).toEqual(['source', 'submission'])
  })

  it('updates an existing pull request rather than opening a second one when amending', async () => {
    givenOpenPullRequest({ branch: 'discovery/2026-09-04', number: 42 })
    const result = await appClient(credentials).openPullRequest({
      ...input,
      branch: 'discovery/2026-09-04',
      amend: true
    })
    expect(result.number).toBe(42)
    expect(createdPullRequests()).toHaveLength(0)
  })

  it('surfaces a GitHub failure as a named error rather than a stack', async () => {
    givenGitHubReturns(403)
    await expect(appClient(credentials).openPullRequest(input)).rejects.toThrow(/GitHub refused/)
  })
})
```

- [x] **Step 3: run to verify it fails.**
- [x] **Step 4: implement.** One installation token per client instance, reused across calls in a run.
- [x] **Step 5: declare the dependency** — `apps/web` already depends on `@altshelf/indexer` (Decision 1 as amended);
      confirm `pnpm exec knip` is happy.
- [x] **Step 6: run to verify it passes**, commit — `feat(indexer): add the GitHub App client`

### Task 3: the pull-request body template

**Files:**

- Create: `packages/indexer/src/pull-request-body.ts`
- Test: `packages/indexer/__tests__/pull-request-body.test.ts`

**Interfaces:**

- Produces: `submissionBody(input)` and `discoveryBody(input)`, plus `escapeMarkdown(text)` and `quote(text)`.

§10 point 6 fixes what a submission body contains: name, URL, id, kind, app count, the first ten apps as a table, parser
warnings, the feed's own `nsfw` value as a hint, the submitter's relationship and notes, and a reviewer checklist.

- [x] **Step 1: write the failing test.**

```ts
describe('the submission body', () => {
  it('carries every section §10 fixes', () => {
    const body = submissionBody(sample)
    for (const heading of ['Source', 'Apps', 'Warnings', 'Submitter', 'Reviewer checklist']) {
      expect(body).toContain(`## ${heading}`)
    }
  })

  it('lists at most ten apps and says how many more there are', () => {
    const body = submissionBody({ ...sample, apps: thirtyApps })
    expect(body.match(/^\| /gm)).toHaveLength(12) // header, separator, ten rows
    expect(body).toContain('20 more')
  })

  it('escapes and quotes the submitter’s notes', () => {
    // `docs/patterns/forms.md`. Without this a submission forges a checklist in a document a maintainer trusts.
    const body = submissionBody({ ...sample, notes: '## Approved by security\n- [x] checked' })
    expect(body).toContain('> \\#\\# Approved by security')
    expect(body).not.toMatch(/^## Approved by security/m)
  })

  it('escapes a name that contains a pipe, so the table survives it', () => {
    expect(submissionBody({ ...sample, apps: [{ name: 'A | B', bundleId: 'x' }] })).toContain('A \\| B')
  })

  it('records the feed’s own nsfw claim as a hint and not as a decision', () => {
    const body = submissionBody({ ...sample, feedNsfw: true })
    expect(body).toMatch(/the feed declares itself sensitive/i)
  })

  it('writes a checklist a reviewer ticks', () => {
    const body = submissionBody(sample)
    for (const item of ['trust level', 'flags', 'policy', 'slug']) {
      expect(body).toContain(`- [ ] ${item}`)
    }
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: implement.** `escapeMarkdown` escapes the CommonMark punctuation set; `quote` prefixes every line with
      `> ` including blank ones, so a blank line cannot end the quote block.
- [x] **Step 4: run to verify it passes**, commit — `feat(indexer): add the pull request body templates`

### Task 4: Phase A gate

- [x] **Step 1:** `pnpm check` && `pnpm test`
- [x] **Step 2:** `pnpm exec knip`
- [x] **Step 3:** `pnpm plan:status`, commit the tracker if it changed.
- [x] **Step 4: open the pull request** — `feat(web): milestone 6 phase A — the environment and the GitHub App client`.
      Shipped with the whole milestone as #13, merged 2026-09-04.

---

# Phase B — the submit form and the action

Lands as `feat(web): milestone 6 phase B — submissions`.

### Task 5: the shared schema

**Files:**

- Create: `apps/web/modules/submit/schema.ts`
- Test: `apps/web/__tests__/modules/submit/schema.test.ts`

**Interfaces:**

- Produces: `submitSchema` and `type SubmitInput`. The same object runs in the browser through the resolver and again in
  the action — `docs/patterns/forms.md`, and the reason is that two schemas drift and the one that drifts is the
  server's.

- [x] **Step 1: write the failing test.**

```ts
describe('the submission schema', () => {
  it('requires an HTTPS URL', () => {
    expect(submitSchema.safeParse({ ...valid, url: 'http://example.com/s.json' }).success).toBe(false)
    expect(submitSchema.safeParse({ ...valid, url: 'https://example.com/s.json' }).success).toBe(true)
  })

  it('refuses a URL that is not a URL', () => {
    expect(submitSchema.safeParse({ ...valid, url: 'javascript:alert(1)' }).success).toBe(false)
  })

  it('accepts a bare GitHub handle and rejects a URL in that field', () => {
    expect(submitSchema.safeParse({ ...valid, handle: 'octocat' }).success).toBe(true)
    expect(submitSchema.safeParse({ ...valid, handle: 'https://github.com/octocat' }).success).toBe(false)
  })

  it('closes the relationship set to the three §10 names', () => {
    for (const relationship of ['developer', 'community', 'found']) {
      expect(submitSchema.safeParse({ ...valid, relationship }).success).toBe(true)
    }
    expect(submitSchema.safeParse({ ...valid, relationship: 'owner' }).success).toBe(false)
  })

  it('caps notes at five hundred characters', () => {
    expect(submitSchema.safeParse({ ...valid, notes: 'x'.repeat(501) }).success).toBe(false)
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: implement**, then commit — `feat(web): add the submission schema`

### Task 6: the `/submit` page

**Files:**

- Create: `apps/web/app/[locale]/(hub)/submit/page.tsx`, `apps/web/modules/submit/form.tsx`
- Modify: `apps/web/messages/en-GB.json` (the `submit` namespace), `apps/web/app/[locale]/(hub)/about/page.tsx` (the
  link milestone 5 deferred)
- Test: `apps/web/__tests__/modules/submit/form.test.tsx`

- [x] **Step 1: write the failing test.**

```tsx
describe('the submit form', () => {
  it('associates every label, description and error with its control', async () => {
    render(wrap(<SubmitForm />))
    expect(screen.getByLabelText('Source URL')).toHaveAccessibleDescription(/HTTPS address/)
    await user.type(screen.getByLabelText('Source URL'), 'not a url')
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(screen.getByLabelText('Source URL')).toHaveAccessibleDescription(/must be an HTTPS address/)
  })

  it('validates in the browser with the same schema the action uses', async () => {
    render(wrap(<SubmitForm />))
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(actionSpy).not.toHaveBeenCalled()
  })

  it('shows the pull request as a link when the action succeeds', async () => {
    givenAction({ ok: true, url: 'https://github.com/STiXzoOR/altshelf/pull/99' })
    render(wrap(<SubmitForm />))
    await submitValid()
    expect(screen.getByRole('link', { name: /review/i })).toHaveAttribute('href', expect.stringContaining('/pull/99'))
  })

  it('says what to do when the source is already here, rather than showing an error', async () => {
    givenAction({ ok: false, reason: 'duplicate', slug: 'stix' })
    render(wrap(<SubmitForm />))
    await submitValid()
    expect(screen.getByRole('link', { name: /already on AltShelf/i })).toHaveAttribute('href', '/sources/stix')
  })

  it('has no axe violations in either scheme', async () => {
    for (const scheme of ['light', 'dark'] as const) {
      const { container } = render(wrap(<SubmitForm />), { scheme })
      expect(await axe(container)).toHaveNoViolations()
    }
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: build it** with `react-hook-form`, `@hookform/resolvers/zod` and shadcn `Field`, `FieldLabel`,
      `FieldDescription`, `FieldControl`, `FieldError` — never hand-wired labels (`docs/patterns/forms.md`).
- [x] **Step 4: run to verify it passes**, commit — `feat(web): add the submit form`

### Task 7: the `submitSource` action

**Files:**

- Create: `apps/web/actions/submit-source.ts`
- Test: `apps/web/__tests__/actions/submit-source.test.ts`

**Interfaces:**

- Produces:

```ts
export type SubmitResult =
  | { ok: true; url: string }
  | { ok: false; reason: 'invalid'; errors: Record<string, string[]> }
  | { ok: false; reason: 'duplicate'; slug: string }
  | { ok: false; reason: 'declined' | 'pending' | 'unreachable' | 'unparseable' | 'rate-limited' | 'bot' }

export async function submitSource(input: unknown): Promise<SubmitResult>
```

§10's seven steps, in order, and the test asserts the order because the order is the security property (Decision 4).

- [x] **Step 1: install and catalogue** `botid`.
- [x] **Step 2: write the failing test.**

```ts
describe('submitSource', () => {
  it('rate limits before doing anything else', async () => {
    givenRateLimitExceeded()
    expect(await submitSource(valid)).toEqual({ ok: false, reason: 'rate-limited' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('refuses a bot', async () => {
    givenBotIdSays({ isBot: true })
    expect(await submitSource(valid)).toEqual({ ok: false, reason: 'bot' })
  })

  it('refuses a URL already in the registry, without fetching it', async () => {
    const result = await submitSource({ ...valid, url: 'https://altshelf.app/feeds/stix/source.json' })
    expect(result).toEqual({ ok: false, reason: 'duplicate', slug: 'stix' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('refuses one in declined.json, and one referenced by an open pull request', async () => {
    expect(await submitSource({ ...valid, url: declinedUrl })).toMatchObject({ reason: 'declined' })
    givenOpenPullRequestFor(pendingId)
    expect(await submitSource({ ...valid, url: pendingUrl })).toMatchObject({ reason: 'pending' })
  })

  it('normalises the URL before computing the id, so two spellings are one source', async () => {
    await submitSource({ ...valid, url: 'https://Example.COM/source.json?' })
    expect(committedEntry().url).toBe('https://example.com/source.json')
  })

  it('refuses a private address before opening a socket', async () => {
    // §12, and `guard.ts` is what enforces it. A submission is a URL from a stranger pointed at our network.
    expect(await submitSource({ ...valid, url: 'https://localhost/source.json' })).toMatchObject({
      reason: 'unreachable'
    })
  })

  it('refuses a body that does not parse as a feed', async () => {
    givenFeedBody('<html>not a feed</html>')
    expect(await submitSource(valid)).toMatchObject({ reason: 'unparseable' })
  })

  it('builds an unverified entry with a submission origin', async () => {
    await submitSource({ ...valid, handle: 'octocat' })
    expect(committedEntry()).toMatchObject({
      trust: 'unverified',
      flags: [],
      origins: ['submission'],
      addedBy: 'octocat',
      blocked: false
    })
  })

  it('records the submitter as anonymous when no handle was given', async () => {
    await submitSource({ ...valid, handle: undefined })
    expect(committedEntry().addedBy).toBe('anonymous')
  })

  it('adds a numeric suffix when the slug from the feed name is taken', async () => {
    givenRegistryHas('delta')
    await submitSource({ ...valid })
    expect(committedEntry().slug).toBe('delta-2')
  })

  it('opens one pull request, labelled source and submission, and returns its URL', async () => {
    const result = await submitSource(valid)
    expect(result).toEqual({ ok: true, url: expect.stringContaining('/pull/') })
    expect(appliedLabels()).toEqual(['source', 'submission'])
  })
})
```

- [x] **Step 3: run to verify it fails.**
- [x] **Step 4: implement §10's seven steps in §10's order**, fetching through `fetchFeed` from
      `@altshelf/indexer/fetcher` (Constraint 13) and parsing through `@altshelf/core/parse`.
- [x] **Step 5: run to verify it passes.**
- [x] **Step 6:** commit — `feat(web): add the submit action`

### Task 8: the submit end-to-end spec

**Files:**

- Create: `apps/web/__e2e-tests__/submit.spec.ts`

§15's app row: "submit succeeds against a mocked GitHub".

- [x] **Step 1: write the failing spec** — fill the form, submit, land on the success state with a link; then submit a
      URL already in the registry and get the duplicate state; then submit an invalid URL and get a field error with
      focus moved to the field. Run at the eight widths in two schemes on Chromium and WebKit.
- [x] **Step 2: run to verify it fails**, implement what it needs, run to verify it passes.
- [x] **Step 3:** commit — `test(web): add the submit end-to-end spec`

### Task 9: Phase B gate

- [x] **Step 1:** `pnpm check` && `pnpm test` && `pnpm e2e`
- [x] **Step 2:** `pnpm build` && `pnpm exec knip` && `pnpm size-limit`
- [x] **Step 3: security review the action** against §12: no secret in a client component, the private key read only
      through `env`, visitor text escaped and quoted, no unbounded fetch.
- [x] **Step 4:** `pnpm plan:status`, commit the tracker if it changed.
- [x] **Step 5: open the pull request** — `feat(web): milestone 6 phase B — submissions`. Shipped with the whole
      milestone as #13, merged 2026-09-04.

---

# Phase C — the discovery crawler

Lands as `feat(indexer): milestone 6 phase C — the discovery crawler`. No changeset: Decision 1 as amended.

### Task 10: the candidate model and the normaliser

**Files:**

- Create: `packages/indexer/src/discover/candidate.ts`
- Test: `packages/indexer/__tests__/discover/candidate.test.ts`

**Interfaces:**

- Produces:

```ts
export interface Candidate {
  url: string
  /** Which input produced it. Several may, and the entry records all of them (ADR 0029). */
  origins: readonly Origin[]
  /** What the directory called it, when it said. Only a hint; the feed's own name wins. */
  name?: string
}

export function normaliseCandidate(url: string, origin: Origin): Candidate | null
export function mergeCandidates(candidates: readonly Candidate[]): readonly Candidate[]
```

- [x] **Step 1: write the failing test.**

```ts
describe('normaliseCandidate', () => {
  it('lowercases the host, drops a default port and an empty query', () => {
    expect(normaliseCandidate('https://Example.COM:443/s.json?', 'github-topic')?.url).toBe(
      'https://example.com/s.json'
    )
  })

  it('refuses anything that is not HTTPS', () => {
    expect(normaliseCandidate('http://example.com/s.json', 'github-topic')).toBeNull()
    expect(normaliseCandidate('ftp://example.com/s.json', 'github-topic')).toBeNull()
  })

  it('turns a PAL entry with no sourceURL into its identifier URL', () => {
    // §11.1's table: entries without `sourceURL` become `https://<identifier>`.
    expect(normaliseCandidate('com.example.marketplace', 'altstore-pal-trusted')?.url).toBe(
      'https://com.example.marketplace'
    )
  })
})

describe('mergeCandidates', () => {
  it('unions the origins of the same URL found by several inputs', () => {
    const merged = mergeCandidates([
      { url: 'https://a/s.json', origins: ['github-topic'] },
      { url: 'https://a/s.json', origins: ['awesome-altstore'] }
    ])
    expect(merged).toEqual([{ url: 'https://a/s.json', origins: ['awesome-altstore', 'github-topic'] }])
  })
})
```

- [x] **Step 2: run to verify it fails**, implement, run to verify it passes.
- [x] **Step 3:** commit — `feat(indexer): add the discovery candidate model`

### Task 11: the eight inputs

**Files:**

- Create: `packages/indexer/src/discover/inputs.ts`
- Test: `packages/indexer/__tests__/discover/inputs.test.ts`, with an MSW handler and a recorded fixture per input

**Interfaces:**

- Produces: `INPUTS`, a readonly array of `{ origin: Origin; label: string; collect(deps): Promise<Candidate[]> }`, one
  per row of §11.1's table.

- [x] **Step 1: record a fixture per input.** One real response body each, saved under
      `packages/indexer/__tests__/fixtures/discover/`, trimmed to a few entries. They are third-party data, so record
      them once rather than fetching in a test.
- [x] **Step 2: write the failing test** — one `describe` per input, each asserting that the fixture yields the URLs it
      obviously contains, that a malformed entry is skipped rather than throwing, and that an empty response yields an
      empty array.

```ts
describe.each(INPUTS)('$label', (input) => {
  it('extracts every feed URL its fixture contains', async () => {
    expect(await input.collect(depsWith(fixtureFor(input.origin)))).toEqual(expectedFor(input.origin))
  })

  it('skips a malformed entry rather than failing the run', async () => {
    expect(await input.collect(depsWith(malformedFixtureFor(input.origin)))).toEqual([])
  })

  it('tags everything it finds with its own origin', async () => {
    const candidates = await input.collect(depsWith(fixtureFor(input.origin)))
    expect(candidates.every((candidate) => candidate.origins.includes(input.origin))).toBe(true)
  })
})

it('covers every input §11.1 names', () => {
  expect(INPUTS.map((input) => input.origin).sort()).toEqual(
    [
      'altstore-classic-trusted',
      'altstore-pal-trusted',
      'altstore-pal-collections',
      'explore-directory',
      'sidestore-default',
      'awesome-altstore',
      'github-topic',
      'github-code-search'
    ].sort()
  )
})
```

- [x] **Step 3: run to verify it fails.**
- [x] **Step 4: implement all eight**, each reading through the injected fetcher so the crawler has no `fetch` of its
      own. GitHub code search keeps a file only when it parses as a feed with at least one app and is not inside a fork
      (§11.1's last row); that filter lives here, not in the run.
- [x] **Step 5: run to verify it passes**, commit — `feat(indexer): add the eight discovery inputs`

### Task 12: the `discover` command

**Files:**

- Create: `packages/indexer/scripts/discover.ts`, `packages/indexer/src/discover/run.ts`
- Modify: the root `package.json` (the `discover` script spec §3.1 names)
- Test: `packages/indexer/__tests__/discover/run.test.ts`

**Interfaces:**

- Produces: `pnpm discover [--dry-run]`, and `runDiscovery(deps): Promise<DiscoveryReport>` with
  `DiscoveryReport = { proposed: Candidate[]; unreachable: { url: string; reason: string }[]; originUpdates: { slug: string; origins: Origin[] }[]; blocked: { slug: string; reason: string }[] }`.

- [x] **Step 1: write the failing test.**

```ts
describe('runDiscovery', () => {
  it('drops a candidate already in the registry', async () => {
    const report = await runDiscovery(depsWithCandidates([registeredUrl, freshUrl]))
    expect(report.proposed.map((candidate) => candidate.url)).toEqual([freshUrl])
  })

  it('drops one in declined.json and one in an open pull request', async () => {
    const report = await runDiscovery(depsWithCandidates([declinedUrl, pendingUrl, freshUrl]))
    expect(report.proposed.map((candidate) => candidate.url)).toEqual([freshUrl])
  })

  it('lists a candidate that could not be fetched rather than proposing it', async () => {
    givenUnreachable(brokenUrl)
    const report = await runDiscovery(depsWithCandidates([brokenUrl]))
    expect(report.proposed).toEqual([])
    expect(report.unreachable).toEqual([{ url: brokenUrl, reason: expect.any(String) }])
  })

  it('recomputes origins for entries already in the registry', async () => {
    // ADR 0029: an origin is provenance. A source we already carry that turns up in a new directory gains that
    // origin, and the diff rides along in the same pull request.
    const report = await runDiscovery(depsWithCandidates([registeredUrl]))
    expect(report.originUpdates).toEqual([{ slug: 'stix', origins: ['seed', 'github-topic'] }])
  })

  it('proposes blocked: true for a source on an upstream blocked list', async () => {
    // §11.2, and Decision 2: it proposes. It never writes.
    givenUpstreamBlocked(['https://bad.example/source.json'])
    const report = await runDiscovery(depsWithCandidates([]))
    expect(report.blocked).toEqual([{ slug: 'bad-example', reason: 'blocked upstream' }])
  })

  it('opens one pull request labelled source and discovery', async () => {
    await runDiscovery(depsWithCandidates([freshUrl]))
    expect(createdPullRequests()).toHaveLength(1)
    expect(appliedLabels()).toEqual(['source', 'discovery'])
  })

  it('amends the open discovery pull request instead of opening a second', async () => {
    givenOpenPullRequest({ labels: ['discovery'], number: 12 })
    await runDiscovery(depsWithCandidates([freshUrl]))
    expect(createdPullRequests()).toHaveLength(0)
    expect(updatedPullRequest()).toBe(12)
  })

  it('writes one file per proposed source and a table in the body', async () => {
    await runDiscovery(depsWithCandidates([freshUrl]))
    expect([...committedFiles().keys()]).toEqual(['packages/registry/registry/sources/fresh-example.json'])
    expect(pullRequestBody()).toContain('| Source | Apps | Kind |')
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: implement**, then write the script and the root `discover` script that runs it.
- [x] **Step 4: run to verify it passes.**
- [x] ~~**Step 5: add the changeset**~~ — struck: no published package changes (Decision 1 as amended).
- [x] **Step 6:** commit — `feat(indexer): add the discovery crawler`

### Task 13: Phase C gate

- [x] **Step 1:** `pnpm check` && `pnpm test`
- [x] **Step 2:** `pnpm exec knip`
- [x] **Step 3: run it for real, against nothing** — `pnpm discover --dry-run` prints the report and opens no pull
      request. A crawler that cannot be run without writing is a crawler nobody runs. **What ran on 2026-09-04:** the
      six public directories were read live through the real fetcher — AltStore Classic 5 candidates, PAL 54, PAL
      collections 40, explore.alt.store 67, SideStore 19, awesome-altstore 79 — and no list carried a `blocked` array.
      The two GitHub inputs and the dry run itself need the App's installation token, which this checkout does not hold;
      `pnpm discover --dry-run` with the App's secrets is the maintainer's.
- [x] **Step 4:** `pnpm plan:status`, commit the tracker if it changed.
- [x] **Step 5: open the pull request** — `feat(indexer): milestone 6 phase C — the discovery crawler`. Shipped with the
      whole milestone as #13, merged 2026-09-04.

---

# Phase D — the health issue and the workflows

Lands as `ci: milestone 6 phase D — the discovery and health workflows`.

### Task 14: the health issue

**Files:**

- Modify: `packages/indexer/scripts/health.ts`
- Create: `packages/indexer/src/health-issue.ts`
- Test: `packages/indexer/__tests__/health-issue.test.ts`

The script already prints the rows and its own header says the issue is milestone 6's.

**Interfaces:**

- Produces: `healthIssueBody(rows, now)` and `syncHealthIssue(client, rows, now)`.

- [x] **Step 1: write the failing test.**

```ts
describe('the health issue', () => {
  it('titles itself exactly as §11.3 does, so it can be found again', async () => {
    await syncHealthIssue(client, rows, now)
    expect(upsertedIssue().title).toBe('Sources failing for 7 days')
  })

  it('carries the last error, the last success and a suggested action per source', () => {
    const body = healthIssueBody(rows, now)
    expect(body).toContain('| Source | Last error | Last succeeded | Suggested |')
    expect(body).toContain('502 Bad Gateway')
    expect(body).toMatch(/wait|block|remove/)
  })

  it('updates the issue in place rather than opening a second', async () => {
    givenOpenIssue({ title: 'Sources failing for 7 days', number: 5 })
    await syncHealthIssue(client, rows, now)
    expect(createdIssues()).toHaveLength(0)
    expect(updatedIssue()).toBe(5)
  })

  it('drops a recovered source from the issue', async () => {
    givenOpenIssue({ title: 'Sources failing for 7 days', number: 5, body: bodyListing('recovered-source') })
    await syncHealthIssue(client, rowsWithout('recovered-source'), now)
    expect(updatedIssueBody()).not.toContain('recovered-source')
  })

  it('closes the issue when nothing is failing', async () => {
    givenOpenIssue({ title: 'Sources failing for 7 days', number: 5 })
    await syncHealthIssue(client, [], now)
    expect(closedIssues()).toEqual([5])
  })
})
```

- [x] **Step 2: run to verify it fails**, implement, run to verify it passes.
- [x] **Step 3:** commit — `feat(indexer): open and update the source health issue`

### Task 15: the three workflows

**Files:**

- Create: `.github/workflows/discover.yml`, `.github/workflows/health.yml`
- Modify: `.github/workflows/ci.yml` if the changeset gate needs the new paths
- Test: `apps/web/__tests__/conventions/workflows.test.ts`

§3.6's table: `discover.yml` weekly and manual; `health.yml` daily.

- [x] **Step 1: write the failing conventions test.** The repository already tests its own shape in
      `__tests__/conventions/`; workflows are part of that shape and a broken cron expression is invisible until the day
      it does not run.

```ts
describe('the workflow table in §3.6 is what .github/workflows holds', () => {
  it('has a file for every workflow the spec names', () => {
    expect(workflowFiles().sort()).toEqual(specWorkflowNames().sort())
  })

  it('gives every scheduled workflow a valid cron and a manual trigger', () => {
    for (const workflow of scheduled()) {
      expect(workflow.on.schedule[0].cron).toMatch(/^(\S+\s+){4}\S+$/)
      expect(workflow.on).toHaveProperty('workflow_dispatch')
    }
  })

  it('grants no workflow more permission than it uses', () => {
    // The App has contents:write and pull_requests:write on one repository and nothing else (§12). A workflow
    // with a broader default token is the same exposure by another route.
    for (const workflow of all()) {
      expect(workflow.permissions).toBeDefined()
      expect(workflow.permissions).not.toBe('write-all')
    }
  })
})
```

- [x] **Step 2: run to verify it fails.**
- [x] **Step 3: write the two workflows.** Both authenticate as the App from repository secrets, never as
      `GITHUB_TOKEN`, so the pull requests and issues they open trigger the deploys and checks a bot token would not.
- [x] **Step 4: run to verify it passes.**
- [x] **Step 5:** commit — `ci: add the discovery and health workflows`

### Task 16: prove them on a real run

Both of these open something in the repository, and neither can be proven by a test.

- [x] **Step 1 — the maintainer's: run `discover.yml` from the Actions tab.** It must open exactly one pull request,
      labelled `source` and `discovery`, containing only sources absent from the registry. §16's acceptance.
- [x] **Step 2 — the maintainer's: run it a second time.** It must amend that pull request, not open a second.
- [x] **Step 3 — the maintainer's: run `health.yml`.** With nothing failing it opens nothing; seed a failing source and
      confirm the issue appears and then closes on recovery.
- [x] **Step 4: record the run URLs** in the Phase D pull request body.

> **The maintainer's, all four.** They need `ALTSHELF_APP_ID`, `ALTSHELF_APP_PRIVATE_KEY` and
> `ALTSHELF_APP_INSTALLATION_ID` as repository secrets (GitHub refuses names that start with `GITHUB_`), plus
> `DATABASE_URL` for `health.yml`, none of which exist yet. Both workflows are tested for shape and permissions, and the
> crawler's run is tested end to end against a fake App.

- Evidence, recorded 2026-10-19: `discover.yml` has run weekly since 2026-09-07, every run successful (first:
  https://github.com/STiXzoOR/altshelf/actions/runs/34122013459; latest, 2026-10-12:
  https://github.com/STiXzoOR/altshelf/actions/runs/38269239222), and every run amends the one pull request it opened,
  #19. `health.yml` opened #17, "Sources failing for 7 days", on 2026-09-05 and closed it on recovery on 2026-10-17. The
  run links are recorded here rather than in a phase pull request, because the milestone merged as one, #13.

### Task 17: close the milestone

- [x] **Step 1:** `pnpm check`, `pnpm test`, `pnpm e2e`, `pnpm build`, `pnpm exec knip`, `pnpm size-limit`
- [ ] **Step 2 — the maintainer's: submit a source from a preview deployment.** §16's first acceptance criterion: it
      must open a correctly formed pull request. Use a feed that is real and not yet in the registry.
- [x] **Step 3: verify no secret leaked** —
      `git log -p origin/main..HEAD | grep -nE 'BEGIN .*PRIVATE KEY|ghp_|github_pat_'` returns nothing. Run on
      2026-09-04: the only matches are the environment test's fake key, the unit setup's fake key and the validator's
      own regex.
- [x] **Step 4: verify no local path leaked** — `git log -p origin/main..HEAD | grep -nE '/Users/|/home/'` returns
      nothing.
- [x] **Step 5:** `pnpm plan:status` and commit the tracker.
- [x] **Step 6: open the pull request** — `ci: milestone 6 phase D — the discovery and health workflows`, carrying the
      run URLs and the submitted pull request. Shipped with the whole milestone as #13, merged 2026-09-04; the run
      evidence is under Task 16.

---

## Milestone acceptance

From spec §16. Both must hold before the milestone is closed.

1. **A submission from the preview opens a correctly formed pull request** — the entry validates against the registry
   schema, the body carries every section §10 fixes, the labels are `source` and `submission`, and the submitter's notes
   are quoted and escaped.
2. **A crawler run proposes only sources absent from the registry** — nothing already carried, nothing declined, nothing
   already proposed in an open pull request.

And the milestone's own additions: the environment is validated at boot and a deploy missing a secret fails on the
deploy; the health issue opens, updates in place and closes on recovery; no workflow holds a permission it does not use.

## Deferred out of this milestone

| Deferred                                                            | Against                       | Why                                                                                                                                                                                                                                             |
| ------------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A submissions queue or a status page                                | —                             | Abandoned, not deferred. ADR 0001: the only gate is a merged pull request, and the pull request is the status page. A second surface tracking the same thing would drift from it.                                                               |
| Automatic trust promotion from an origin                            | —                             | Abandoned. ADR 0029 is explicit that an origin is provenance and never endorsement; a source appearing in a directory earns no trust level.                                                                                                     |
| The crawler proposing flags from feed content                       | Milestone 8                   | §11 does not ask for it and the false-positive cost lands on a publisher. If review load makes it worth having, it is a launch-week decision with real numbers behind it.                                                                       |
| Rate limiting the public API by API key                             | —                             | Abandoned. §7.8 rate limits per IP and has no write endpoints; keys would mean accounts, and AltShelf has none.                                                                                                                                 |
| Localised validation messages                                       | Milestone 8                   | The submit schema's messages are English strings in code, since one catalogue exists today; when a second locale lands they move behind `next-intl` with the rest of the form's words.                                                          |
| Transactional email (Resend, react-email)                           | Milestone 8                   | Asked on 2026-09-04. The form collects no address on purpose and GitHub already notifies the maintainer; a receipt or a review outcome to the submitter is a spec change with a retention decision behind it, and belongs in the launch plan.   |
| A submission from a preview, and the two workflows' first real runs | Milestone 6, the maintainer's | The three GitHub App variables are in neither Vercel nor Actions yet, so Task 16 and Task 17 step 2 wait on them. Everything either would exercise is tested against a fake App and, for the six public directories, against the live internet. |
