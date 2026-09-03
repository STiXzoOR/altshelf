---
title: oxlint and oxfmt, with no ESLint and no Prettier
status: accepted
date: 2026-09-02
decision: Linting is oxlint and formatting is oxfmt. ESLint and Prettier are not used.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

Speed, and one configuration instead of two ecosystems of plugins and their disagreements about the same file.

## Decision

Linting is oxlint and formatting is oxfmt. ESLint and Prettier are not used.

## Consequences

Lint and format run over the whole tree in under a second, so they are not Turborepo tasks at all — the root runs them
once. Only safe fixes are ever applied automatically. House rules live in `lint/altshelf-style.mjs` as an oxlint plugin
with its own tests, and `**/AGENTS.md` is excluded from formatting so agent documents keep their line breaks.
