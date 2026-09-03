# @altshelf/cli

Extends the root `AGENTS.md`. Rules stated there are not repeated here.

## Identity

The `altshelf` command line, published to npm: building a source's feed and assets, syncing from upstream releases,
linting registry entries, running the indexer, and reporting source health. It is what the STiX workflows and the
scheduled jobs invoke, and what a source maintainer runs locally.

This package is **not** where feed semantics live — it calls `@altshelf/core` for that. It is also not a place for
interactive prompts: every command must run unattended in a workflow with flags alone.

## Public surface

The `altshelf` binary and its commands, plus the `exports` map for programmatic use. The command names and their
flags are the contract, because workflows and other people's scripts call them.

Source lands in milestone 2 (spec section 4), ported from the predecessor's JavaScript modules.

## When to use

A new command, a flag, or a change to what a command prints — its output is parsed by workflows and posted as pull
request comments.

## Before building

Read spec section 4. Milestone 2's brief must restore the `tsdown` build wiring before anything here can publish; it
was removed in milestone 1a because a build with no source fails. This package is published, so a change needs a
changeset.

## Anti-patterns

- An interactive prompt, or a command that cannot run headless.
- Re-implementing parsing, kinds or validation instead of calling `@altshelf/core`.
- Writing to the network outside the fetcher's rules.
- Output that changes shape without the workflow that parses it changing too.
