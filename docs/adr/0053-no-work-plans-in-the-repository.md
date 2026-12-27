---
title: No work plans in the repository
status: accepted
date: 2026-12-27
decision: The thirteen work plans and the tracker over them are gone. `docs/ROADMAP.md` says what is still open.
spec: docs/specs/2026-09-02-altshelf-design.md#16-milestones
---

## Context

Each milestone had a plan: every step, every file and every command, ticked as it was done. `docs/plans/` had 17,000
lines of them, more than the rest of the documents together, and a script totalled the ticks. They were written for the
people and the agents who did the work. The repository became public on 27 December 2026, and to a visitor they say how
something was built that has changed since.

## Decision

- `docs/plans/`, `scripts/plan-status.ts`, its test and `pnpm plan:status` are removed. The history keeps them.
- What was still open in them, and is still wanted, is in `docs/ROADMAP.md`, in a sentence or two each.
- A plan for a piece of work stays with whoever does it. What outlives the work is a decision, and has a record here.

## Consequences

- This amends ADR 0025: something that is put off is written in `docs/ROADMAP.md` or is an issue, and no longer needs a
  milestone.
- A comment in the code that names a plan's task or amendment points at the history. New ones point at a record or at
  the specification.
