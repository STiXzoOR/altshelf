---
title: A pnpm catalog as the single version source
status: accepted
date: 2026-09-02
decision:
  Every dependency version is declared once in the catalog in `pnpm-workspace.yaml`. Manifests reference `catalog:` and
  never a literal version. syncpack is not used.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

Eleven workspaces sharing React, TypeScript, vitest and Tailwind will drift apart without something forcing agreement.
The maintainer’s other monorepo showed the catalog does this on its own.

## Decision

Every dependency version is declared once in the catalog in `pnpm-workspace.yaml`. Manifests reference `catalog:` and
never a literal version. syncpack is not used.

## Consequences

One place to bump a version and no possibility of two workspaces disagreeing, without a second tool to install and keep
configured. Renovate edits the catalog. The rule bites in practice: a version pinned anywhere else is a defect, and a
catalog entry no workspace declares is not installed at all.
