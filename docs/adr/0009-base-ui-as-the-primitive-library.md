---
title: Base UI as the primitive library, with no Radix anywhere
status: superseded by ADR 0049
date: 2026-09-02
decision: Every unstyled primitive comes from Base UI. Radix, `radix-ui` and `@radix-ui/*` are banned outright.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

Base UI is shadcn's direction and is already the primitive layer in the maintainer's other monorepo. Allowing both would
mean two focus-management implementations, two portal strategies and two sets of accessibility behaviour in one tree.

## Decision

Every unstyled primitive comes from Base UI. Radix, `radix-ui` and `@radix-ui/*` are banned outright.

## Consequences

One primitive model to learn and one set of behaviours to test. The ban is mechanical rather than a convention: the
`no-radix` rule in `lint/altshelf-style.mjs` fails the build on any import of `@radix-ui/*`, `radix-ui` or `vaul`,
including re-exports and dynamic imports, and has tests in `lint/__tests__/`.
