---
title: A shared UI package from day one
status: accepted
date: 2026-09-02
decision: `packages/ui` exists from the first milestone, scaffolded with shadcn's monorepo initialiser.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

The hub and single-source mode render the same components. Building them inside the app first and extracting later would
mean extracting under deadline, with the app already depending on their internals.

## Decision

`packages/ui` exists from the first milestone, scaffolded with shadcn's monorepo initialiser.

## Consequences

Both consumers share one component library, and a contributor adds a component with the shadcn CLI in the place it
belongs. Stories live in the package and run in the app’s Storybook, which doubles as the visual-regression target.
