---
title: The registry lint is a workspace script, not a published CLI command
status: accepted
date: 2026-09-03
decision:
  The registry lint runs as `pnpm registry:lint` from the private `@altshelf/registry`, rather than as an `altshelf
  registry lint` sub-command of the published CLI.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

Spec §5.2 and §16 both wrote the lint as `altshelf registry lint`, which reads naturally and matches the eleven commands
the CLI already has. Milestone 3 found that it cannot be built that way.

`@altshelf/cli` is one of the two published packages (§ "Public surface"). `@altshelf/registry` — which holds the entry
schema, the loader, the lint and the 285 entry files — is private, like every other workspace. A published package
cannot depend on a private one: npm would resolve `@altshelf/registry` against the public registry, find nothing, and
the install would fail.

Two ways around that were tried or considered:

- **Bundling.** tsdown could inline the private package if it were not declared as a dependency. Resolution works, but
  declaration emit fails — `tsgo did not generate dts file for packages/registry/src/lint.ts` — because the bundled
  package is not itself set up to emit types for a consumer. Making it so means giving a private data package a build
  pipeline it otherwise has no use for.
- **Moving the schema into `@altshelf/core`.** Core is published, so the import would be legal. But core is defined as
  the feed format, and a registry entry is a reviewer's judgement about a URL — trust, flags, provenance — rather than
  anything a feed describes. It would blur the one package boundary the project is clearest about.

The third reading is that the premise was wrong. The CLI's other commands — `build`, `sync`, `release`, `version` — are
general-purpose tooling for anyone maintaining an AltStore source, which is why the package is published at all.
`registry lint` is not: it checks AltShelf's own folder of AltShelf's own entries against AltShelf's own closed sets. A
third party installing `@altshelf/cli` has no registry for it to lint.

## Decision

The lint stays in `@altshelf/registry` and runs as `pnpm registry:lint [--fetch] [--json] [--dir <path>]`, invoked by
the pre-commit hook on staged registry files and by `registry.yml` on every pull request that touches them.

`@altshelf/cli` gains no dependency on a private package and stays publishable. Spec §5.2, §3.4 and §16 are reworded to
the script; ADR 0001 predates this and its mention of the old name is left as written, since a record of what was
decided then is the point of it.

`--fetch` borrows the indexer's fetcher through an injected seam rather than importing it, so the rule that only
`@altshelf/indexer` opens a socket to a source still holds, and `@altshelf/registry` does not gain a runtime dependency
on a package that already depends on it.

## Consequences

The command is one word longer and lives beside the other workspace scripts — `pnpm design:sync`, `pnpm ui:add` — which
is where a reader looking for repository tooling would think to find it.

It also draws a line worth having: `@altshelf/cli` is the tool a stranger installs, and anything that only makes sense
inside this repository does not belong in it. The next command that fails that test should become a script too rather
than a twelfth entry in the dispatcher.

Enforced by the absence of a dependency: `packages/cli/package.json` names no private workspace package, and
`published-packages.test.ts` already asserts that both published packages carry the fields npm needs.
