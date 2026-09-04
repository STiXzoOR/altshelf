---
title: Discovery and the GitHub App client live in the indexer, not the published CLI
status: accepted
date: 2026-09-04
decision:
  The discovery crawler runs as the root script `pnpm discover` from the private `@altshelf/indexer`, which also holds
  the GitHub App client and the pull-request body templates the submit action and the health issue share.
  `@altshelf/cli` gains no command and no dependency.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

Spec §11.1 wrote the crawler as `altshelf discover` in the CLI, and the milestone 6 plan put the GitHub App client
beside the CLI's existing release helper so that the web app and the crawler could share it. Milestone 6 found the same
wall milestone 3 did.

The crawler has to fetch candidate URLs under §12's rules, which means the one fetcher in `@altshelf/indexer`; it has to
read the registry folder and the declined list, which live in `@altshelf/registry`; and it has to build a
`RegistryEntry`, whose schema is the registry's. All three packages are private. `@altshelf/cli` is published, and ADR
0030 already records why a published package cannot depend on a private one and why bundling and moving the schema were
both refused. It also drew the line for the next case: a command that only makes sense inside this repository becomes a
workspace script rather than a twelfth entry in the dispatcher.

`discover` fails that test the same way the lint did. A stranger who installs `@altshelf/cli` has no registry to compare
candidates against and no App to open a pull request as. Spec §3.1's list of root scripts already names `discover`
beside `registry:lint`, which is the shape milestone 3 settled on.

The App client follows the crawler. Its three callers are the submit action in `apps/web`, the crawler and the health
issue; two of the three are in the indexer, the third already depends on it, and none of them is the CLI.

## Decision

- `packages/indexer/src/discover/` holds the candidate model, the eight inputs and the run;
  `packages/indexer/scripts/discover.ts` is the entry point and `pnpm discover [--dry-run]` the command. `discover.yml`
  invokes it.
- `packages/indexer/src/github-app.ts` is the one GitHub App client: the installation token, `openPullRequest`,
  `findOpenPullRequests`, `findOpenIssue`, `upsertIssue` and `closeIssue`. `packages/indexer/src/pull-request-body.ts`
  holds the submission and discovery templates and the escaping.
- `apps/web` imports both through `@altshelf/indexer`'s exports map, which it already depends on for the fetcher.
- `@altshelf/cli` is untouched, so milestone 6 changes no published package and needs no changeset.

Spec §11.1 and §3.1 are reworded to the script. The milestone 6 plan records the change against its Decision 1.

## Consequences

The indexer's public surface grows from "the fetcher, the indexing run and the health report" to include the App client
and the crawler, which is a wider remit for a package named for one job. The alternative — a ninth workspace for a
client with three callers — is a spec change for a module of a few hundred lines, and can still be made later by moving
the two files.

The App's private key reaches two places only: Vercel's environment for the submit action, and Actions secrets for the
two scheduled workflows. Nothing published to npm ever loads it.

Enforced the same way as ADR 0030: `packages/cli/package.json` names no private workspace package, and
`published-packages.test.ts` fails if a module appears under `packages/cli/src` without an export.
