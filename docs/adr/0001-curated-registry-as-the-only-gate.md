---
title: A curated registry is the only gate on what appears
status: accepted
date: 2026-09-02
decision:
  Sources appear only when a maintainer merges a registry entry; a public submit form and a weekly crawler propose
  entries as pull requests and nothing else can add one.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

The ecosystem has no central directory and no authority to appeal to. Anything that let visitors publish directly would
need moderation staff, an abuse queue and a way to undo damage quickly — a backend AltShelf has no one to run.

## Decision

Sources appear only when a maintainer merges a registry entry; a public submit form and a weekly crawler propose entries
as pull requests and nothing else can add one.

## Consequences

Review is a pull request, so it inherits history, discussion, revert and CODEOWNERS for free, and there is no moderation
service to operate. The cost is latency: a new source waits for a human. `packages/registry` holds the entries,
`altshelf registry lint` checks them in CI, and `declined.json` stops the crawler re-proposing what was already refused.
