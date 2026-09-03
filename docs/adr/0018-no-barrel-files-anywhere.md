---
title: No barrel files and no index files, anywhere
status: accepted
date: 2026-09-02
decision:
  No `index.*` file exists in the tree. Every package lists its modules one by one in its `exports` map, and the UI
  package is imported one component at a time.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

A barrel makes one import pull a whole directory into the graph. On a storefront whose visitors are mostly on phones,
that shows up directly in what has to be downloaded before anything renders.

## Decision

No `index.*` file exists in the tree. Every package lists its modules one by one in its `exports` map, and the UI
package is imported one component at a time.

## Consequences

Tree shaking and code splitting work as intended, and an import says exactly what it costs. Imports are longer, and
adding a module means editing the `exports` map. The rule is enforced by `no-index-files` in `lint/altshelf-style.mjs`
with tests in `lint/__tests__/`; `lint/__tests__/fixtures/` is the single exempt tree, because a rule needs a bad
example to test against.
