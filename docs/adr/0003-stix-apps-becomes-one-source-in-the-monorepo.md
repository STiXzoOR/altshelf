---
title: STiX Apps becomes one source inside the monorepo
status: accepted
date: 2026-09-02
decision:
  STiX Apps' content moves into `sources/stix/`, the hub renders it like any other source, and the old repository is
  retired while its feed URLs keep serving through a mirror.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

STiX Apps was a standalone Astro site with its own feed pipeline. Keeping it separate would mean maintaining two
storefronts and two build systems for the same job, but its published feed URLs are already installed in people’s
AltStore apps and must not break.

## Decision

STiX Apps' content moves into `sources/stix/`, the hub renders it like any other source, and the old repository is
retired while its feed URLs keep serving through a mirror.

## Consequences

One codebase renders every source, including this one, so a fix reaches all of them at once. Nothing that works today
breaks: `mirror-feeds.yml` pushes the built feeds back to the old repository after each production deploy, indefinitely.
The old repository is archived only after the mirror has run for ninety days, and archiving does not stop it.
