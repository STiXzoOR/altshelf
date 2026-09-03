---
title: A fresh repository rather than a restructure of altsource
status: accepted
date: 2026-09-02
decision: AltShelf is a new repository, not a reorganisation of `altsource`.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

The predecessor repository is a single-source Astro site whose name, history and layout all describe that narrower job.
Restructuring it in place would have carried a misleading name and a history about a different project.

## Decision

AltShelf is a new repository, not a reorganisation of `altsource`.

## Consequences

A clean name and a history that starts at the thing being built, at the cost of losing continuous blame across the move.
Appendix A of the spec records what moves where, and the predecessor keeps serving its feeds through the mirror until it
is archived.
