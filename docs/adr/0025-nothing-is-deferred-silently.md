---
title: Nothing is deferred silently
status: accepted
date: 2026-09-02
decision: Every item in the spec belongs to a numbered milestone. Nothing is dropped without being written down.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

This was the user’s instruction. Scope that quietly disappears between plan and implementation is the failure mode that
makes a spec worthless as a contract.

## Decision

Every item in the spec belongs to a numbered milestone. Nothing is dropped without being written down.

## Consequences

The milestone table in the spec is a complete accounting, so "not yet" is always answerable with a milestone number.
Anything consciously left behind during execution is recorded — as a deferred minor, a parked finding or a ruling —
rather than forgotten.
