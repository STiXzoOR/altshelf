# AltShelf

## Identity

AltShelf is an App Store-style hub over every public AltStore-format source. It reads third-party feeds, stores what
it finds, and renders each source as a full storefront — the same storefront that also deploys standalone for a single
source. This repository is a pnpm monorepo: one Next.js application, one shared UI package, five libraries, shared
tooling presets and a house lint plugin.

AltShelf is **not** an app store and **not** a host. It stores no application binaries and serves no downloads. It
holds a curated registry of feed URLs, a parsed copy of what those feeds say, and pages that present it. Every
download link points at a third party. It is also not a moderation platform: the only gate is a merged pull request.

## Public surface

The deployed site at `altshelf.app`, its public API route handlers, and two packages made to be published to npm —
`@altshelf/core` (the feed format) and `@altshelf/cli`. Neither has been published yet. Every other workspace is
private.

Two files are part of the public surface on purpose: `DESIGN.md` is served at `altshelf.app/design.md` and
`brand.css` beside it, so that an agent or a contributor with no access to this repository can still build something
that belongs on AltShelf.

## When to use

Work here when the task touches the hub, a source page, the feed parser, the registry, the indexer, the database, the
CLI, or the design system. Start from the spec — `docs/specs/2026-09-02-altshelf-design.md` is the contract, and the
milestone table in its section 16 says which milestone owns what.

## Before building

Before building anything new, check in this order:

1. `CONTEXT.md` — the vocabulary. A term used in code must be defined there.
2. `docs/specs/2026-09-02-altshelf-design.md` — the section that owns the area you are touching.
3. `docs/patterns/` — the imperative rules, below.
4. `DESIGN.md` — required before any interface work.
5. `docs/adr/` — why a decision was made, when you are tempted to make it differently.

Before adding a component, check `packages/ui/src/components` and the shadcn registry — `pnpm ui:add` brings one in
already shaped correctly. Before adding a dependency, check the catalog in `pnpm-workspace.yaml`; the version may
already be chosen.

## Anti-patterns

- Creating an `index.ts`, or any barrel that re-exports a directory.
- Importing `lucide-react`, `@radix-ui/*`, `radix-ui` or `vaul`.
- Writing a version literal into a manifest instead of `catalog:`.
- Fetching a third-party feed from the browser, or anywhere but the indexer's fetcher.
- Hand-editing the token frontmatter of `DESIGN.md` instead of running `pnpm design:sync`.
- Putting a bundle identifier, a file name, a hash or a build number on screen.
- Committing an absolute local path, a home directory or a machine name. This repository is destined to be public.

## Commands

| Command | When |
| --- | --- |
| `pnpm check` | The gate. Lint, format and typecheck across every workspace. Run before every commit. |
| `pnpm dev` | The site at localhost, from `apps/web`. |
| `pnpm test` | Unit tests in every workspace. |
| `pnpm e2e` | Playwright, Chromium and WebKit. |
| `pnpm storybook` | The component gallery. Stories live in `packages/ui`, the host is `apps/web`. |
| `pnpm build` | Turborepo build across the graph. |
| `pnpm lint:check` / `pnpm lint:fix` | oxlint, with type-aware rules. Only safe fixes are applied. |
| `pnpm format` / `pnpm format:check` | oxfmt. Skips `AGENTS.md` and `CLAUDE.md` by design. |
| `pnpm typecheck` | `tsrs --noEmit` per workspace, through Turborepo. The way back to `tsc` is in `docs/patterns/code-style.md` §12. |
| `pnpm ui:add <name>` | Add a shadcn component into `packages/ui`. |
| `pnpm ui:diff` | Report divergence from the shadcn registry. Record intentional drift in `docs/ui-drift`. |
| `pnpm size-limit` | The bundle guard. |
| `pnpm lighthouse` | Lighthouse CI against a URL. |
| `pnpm changeset` | Required for any change to `@altshelf/core` or `@altshelf/cli`. |
| `pnpm plan:status` | Regenerate `docs/plans/PROGRESS.md` from the milestone plans. Run it after every task. |

## Workspaces

| Workspace | Holds | Its file |
| --- | --- | --- |
| `apps/web` | The Next.js application, the Storybook host, the end-to-end tests and the repository-wide conventions tests. | `apps/web/AGENTS.md` |
| `packages/ui` | Shared components on UI SDK and shadcn Luma, the token stylesheet, the stories. | `packages/ui/AGENTS.md` |
| `packages/core` | The feed format: parsing, schemas, kinds, deep links, permissions, validation. Published. | `packages/core/AGENTS.md` |
| `packages/cli` | The `altshelf` command line: build, sync, validate, release and the rest of the maintainer tooling. Published. | `packages/cli/AGENTS.md` |
| `packages/db` | The Drizzle schema, migrations and the repository interface the app reads through. | `packages/db/AGENTS.md` |
| `packages/indexer` | The fetcher and the indexing run behind the cron. | `packages/indexer/AGENTS.md` |
| `packages/registry` | The curated source entries, their schema and their lint. | `packages/registry/AGENTS.md` |
| `packages/constants` | The shared vocabulary: storefront view types, the store table, the fixture corpus. | `packages/constants/AGENTS.md` |
| `tooling/typescript`, `tooling/vitest` | Shared presets. No product code. | — |
| `lint` | The house oxlint plugin and its tests. | — |

## Workspace rules

1. No barrel files and no `index.*` file anywhere. Every package lists its modules in its `exports` map, and consumers
   deep-import. The only exempt tree is `lint/__tests__/fixtures`.
2. No `lucide-react`. Icons are Hugeicons, through the wrapper in `packages/ui/src/components/icon.tsx`.
3. No Radix and no `vaul`. Primitives are UI SDK, including phone sheets, and only `packages/ui` imports it (ADR 0049).
4. Dependency versions live in the catalog in `pnpm-workspace.yaml` and nowhere else. A manifest says `catalog:`.
5. A workspace declares only what it imports. A declared dependency with no consumer fails knip.
6. Tests are not colocated: `__tests__/` mirrors the source tree, end-to-end tests live in `apps/web/__e2e-tests__`.
7. vitest only, from the presets in `tooling/vitest`. `vi.*` for mocks; HTTP is mocked with MSW, never by replacing
   `fetch`.
8. Conventional Commits, subject at most 100 characters, scope from the enumerated list in `commitlint.config.mjs`:
   `web`, `ui`, `core`, `db`, `indexer`, `registry`, `cli`, `constants`, `stix`, `docs`, `ci`, `lint`. There is no `spec` scope.
9. A pull request that changes `@altshelf/core` or `@altshelf/cli` needs a changeset. CI fails without one.
10. `packages/ui/src/styles/globals.css` is the only definition of a design token. `DESIGN.md`'s frontmatter is
    generated from it and is never hand-edited.
11. Nothing technical appears on screen: no bundle identifiers, file names, JSON, hashes or build numbers.
12. No absolute local path, home directory, machine name or reference to another local project ever enters a commit.
13. Nothing is deferred silently. Anything left undone is recorded against a milestone.

## Patterns

Imperative rules with good and bad pairs. Read the relevant one before implementing, not after review.

- `docs/patterns/code-style.md` — the numbered style contract: naming, imports, props typing, destructuring, bodies,
  hooks, errors and the anti-pattern list. §4 and §5 are lint errors and the plugin cites them by number.
- `docs/patterns/index-files.md` — the barrel ban, why it exists, and how it is enforced.
- `docs/patterns/components.md` — UI SDK, shadcn, `cn`, `data-slot`, React 19, the icon and primitive bans.
- `docs/patterns/design-system.md` — tokens, the generated design document, the shadcn drift ledger.
- `docs/patterns/localisation.md` — strings as props, explicit locales, and why publisher text is never translated.
- `docs/patterns/data.md` — server-first rendering, `use cache` and tags, the repository seam, feed-fetching rules.
- `docs/patterns/forms.md` — react-hook-form with zod through shadcn `Field`, and escaping visitor text.
- `docs/patterns/testing.md` — where tests live, vitest and MSW, and why knip excludes the catalog.
- `docs/patterns/feeds.md` — parser variants, warnings, and how to add support for a new one.
- `docs/patterns/registry.md` — entry fields, trust, flags, and the review checklist.
- `docs/patterns/storefront-review.md` — how a storefront component is reviewed at all three sizes and in both schemes.

## Reading order

`docs/plans/PROGRESS.md` says what is done and what is next; the plan it points at says how. Then `CONTEXT.md` for the
vocabulary, the spec section that owns your area, the pattern file, and `DESIGN.md` if you are touching an interface.
`docs/adr/` answers "why is it like this" — one record per decision in the spec's section 0.
`CONTRIBUTING.md` covers local setup and how to add a source or a component.
