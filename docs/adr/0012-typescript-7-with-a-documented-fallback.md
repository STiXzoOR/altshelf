---
title: TypeScript 7, with TypeScript 6 as a per-tool fallback
status: accepted
date: 2026-09-02
decision:
  TypeScript 7, the native compiler, is the version the repository type-checks with. Tools that still need the
  JavaScript compiler API run TypeScript 6 as a documented per-tool fallback.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

The native compiler is dramatically faster on a repository this size, and typecheck runs on every push through the
pre-push hook. Some tooling has not moved off the old compiler API.

## Decision

TypeScript 7, the native compiler, is the version the repository type-checks with. Tools that still need the JavaScript
compiler API run TypeScript 6 as a documented per-tool fallback.

## Consequences

Type-checking is fast enough to sit in a hook rather than only in CI. Where a tool cannot use the native compiler, the
fallback is written down beside that tool rather than solved by downgrading the whole repository.
