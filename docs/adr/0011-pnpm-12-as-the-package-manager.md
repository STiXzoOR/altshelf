---
title: pnpm 12 as the package manager
status: accepted
date: 2026-09-02
decision: The monorepo uses pnpm 12 workspaces.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

A monorepo with an app, a UI package and five libraries needs real workspace support, and pnpm 12 is the current
Rust-based release with a supply-chain policy built in.

## Decision

The monorepo uses pnpm 12 workspaces.

## Consequences

Workspaces, the catalog and the dependency cooldown all come from one tool. The cooldown has a practical edge: a package
published in the last day blocks a fresh install, so `minimumReleaseAgeExclude` carries dated, self-expiring exceptions
and `trustLockfile` lets CI install the committed lockfile without re-verifying it.
