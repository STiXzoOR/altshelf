# Contributing to AltShelf

AltShelf is an App Store-style hub over every public AltStore-format source. Contributions are welcome — a source entry,
a bug fix, a component, or a parser variant nobody has handled yet.

Read `AGENTS.md` for how this repository is organised and `CONTEXT.md` for what its words mean. The rules below are the
short version; `docs/patterns/` holds the long one.

## Five-minute setup

You need Node 24 (see `.node-version`) and pnpm 12.

```bash
git clone git@github.com:STiXzoOR/altshelf.git
cd altshelf
pnpm install
ALTSHELF_SNAPSHOT="$PWD/apps/web/catalogue.db" pnpm snapshot:build --limit 20
SKIP_ENV_VALIDATION=1 pnpm dev
```

The second line reads twenty feeds into a catalogue of your own, and the third starts the site without the secrets that
only the submit form needs. It is then at `http://localhost:3000`. Two other things you will want:

```bash
pnpm storybook   # the component gallery, at http://localhost:6006
pnpm check       # the gate: lint, format and typecheck across every workspace
```

## Environment

The site checks three variables while it is starting, so a missing one stops `pnpm dev` and names itself instead of
breaking the one page that needed it. They go in `apps/web/.env.local`, which is never committed.

- The catalogue is a file, not a connection (ADR 0044). Both commands below write it to `ALTSHELF_SNAPSHOT` and stop
  without one, so first run `export ALTSHELF_SNAPSHOT="$PWD/apps/web/catalogue.db"` at the repository's root. Then
  `GH_TOKEN=$(gh auth token) pnpm snapshot:pull` downloads the one the indexer published, or `pnpm snapshot:build` makes
  your own from the feeds, and `--limit 20` keeps that to a minute. Nothing else is needed to see the site with real
  data.
- `ALTSHELF_SNAPSHOT` in `apps/web/.env.local` — where the site reads that file, if it is not `apps/web/catalogue.db`.
- `GITHUB_APP_ID` — the submit form opens its pull request as a GitHub App. The App's settings page gives the id.
- `GITHUB_APP_INSTALLATION_ID` — from that App's installation on the repository, the last part of the installation's
  settings address.
- `GITHUB_APP_PRIVATE_KEY` — generated on the App's settings page and downloaded as a PEM file. Paste all of it, the
  `BEGIN` and `END` lines included.

Almost nothing needs the GitHub App. A checkout that has no App puts `SKIP_ENV_VALIDATION=1` in the same file, and
everything except the submit form works. That escape is for a checkout and for CI, never for a deployment: the whole
point of the check is that a deploy missing a secret fails on the deploy.

The end-to-end suite builds and starts the site as if it were not on Vercel: `vercel env pull` writes `VERCEL="1"` into
`.env.local`, and with it the shell mounts BotID's client, whose challenge script only Vercel serves. Build for the
suite with `VERCEL='' pnpm turbo run build --filter=@altshelf/web`; the Playwright server already unsets it.

**If the git hooks do not run**, you almost certainly have a global `core.hooksPath`. lefthook installs into whatever
path git is configured to use, so set the repository-local one once:

```bash
git config --local core.hooksPath .git/hooks
pnpm exec lefthook install --force
```

## The gate

`pnpm check` is what CI runs first, and it is what your pull request will be judged against before anything else. Run it
before you push. The full set:

| Command            | Checks                                             |
| ------------------ | -------------------------------------------------- |
| `pnpm check`       | oxlint, oxfmt and typecheck across every workspace |
| `pnpm test`        | unit tests                                         |
| `pnpm e2e`         | Playwright, Chromium and WebKit                    |
| `pnpm exec knip`   | unused files, exports and dependencies             |
| `pnpm size-limit`  | the bundle guard                                   |
| `pnpm size:copies` | which modules are copied from chunk to chunk       |

Commits are Conventional Commits, enforced by commitlint: `type(scope): subject`, subject at most 100 characters, and
the scope must be one of `web`, `ui`, `core`, `db`, `indexer`, `registry`, `cli`, `constants`, `stix`, `docs`, `ci`,
`lint`, `deps`, `release`, `repo`.

Types are checked by `tsrs`, a port of TypeScript 7. If you doubt one of its answers, `docs/patterns/code-style.md` §12
says how to ask `tsc`.

A pull request that changes `@altshelf/core` or `@altshelf/cli` needs a changeset — run `pnpm changeset` and commit what
it writes. CI fails without one.

## How to add a source

A source appears on AltShelf when a maintainer merges a registry entry. Nothing else can add one.

Three ways to propose one, in order of least effort:

1. **The submit form on the site** — it opens a pull request for you.
2. **The "Add a source" issue form** — for when you would rather not open a pull request yourself.
3. **A pull request** adding `packages/registry/registry/sources/<slug>.json` directly.

Whichever route, read `docs/patterns/registry.md` first: it carries the field meanings and the review checklist a
maintainer will apply. Submissions always arrive as `unverified` trust; a reviewer decides the rest. Under-flagging is
the mistake that matters, because the notice dialog is what a visitor gets instead of an unpleasant surprise.

AltShelf lists sources it does not endorse, including ones carrying modified apps. That is a deliberate decision — see
`docs/adr/0002-admit-every-source-with-labels-and-notices.md`. What it is not is an invitation to add a source without
labelling it honestly.

## How to add a component

Components live in `packages/ui`, never in `apps/web`, unless they are genuinely specific to one page.

```bash
pnpm ui:add <component>   # brings it in from the shadcn registry, already shaped correctly
```

Then adapt it, and add a story in `packages/ui/stories`. Stories are not optional: they are the component gallery, they
run as tests through Storybook's vitest addon, they are checked for accessibility violations, and they are the
visual-regression target.

Read `docs/patterns/components.md` before you start. The bans are enforced by the house lint plugin and will fail your
build: no `lucide-react`, no Radix, no `vaul`, no barrel files, no arbitrary Tailwind values.

If you change a design token, it goes in `packages/ui/src/styles/globals.css` — the only place a token is defined — and
then you run `pnpm design:sync` and commit what it regenerates.

## How to run the parser corpus

The feed parser is tested against a corpus of real captured feeds rather than synthetic fixtures, because the point is
to survive what the ecosystem actually serves. Section 3 of `docs/research/2026-09-02-source-landscape/report.md`
catalogues the variance the corpus exists to cover.

```bash
pnpm --filter @altshelf/core test
```

The corpus lands with the parser in milestone 2. When adding support for a new variant, add the real body to the corpus
rather than writing a plausible one, write the failing test first, and snapshot the warnings — a change in warnings is a
change in behaviour. `docs/patterns/feeds.md` has the procedure.

## Reporting something

- A **security issue** or a **takedown request**: `SECURITY.md`.
- A **source or app that should not be listed**: the "Report a source or app" issue form, or the Report link on the page
  itself.
- **Anything else**: the bug or feature forms.

## Code of conduct

By participating you agree to `CODE_OF_CONDUCT.md`.
