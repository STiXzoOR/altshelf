---
title: Every source is admitted, with labels rather than exclusion
status: accepted
date: 2026-09-02
decision:
  All sources are listed, including cracked-app libraries and adult ones, carrying trust labels, content flags, a notice
  dialog before entering a flagged source, blurred sensitive artwork, and a block flag that removes a source in one
  deploy.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

A quarter of the sources found in the ecosystem survey carry modified or cracked apps, and a handful are adult.
Excluding them would make AltShelf an incomplete picture of a thing people already use, and would push those users back
to directories that give them no information at all.

## Decision

All sources are listed, including cracked-app libraries and adult ones, carrying trust labels, content flags, a notice
dialog before entering a flagged source, blurred sensitive artwork, and a block flag that removes a source in one
deploy.

## Consequences

AltShelf shows the ecosystem as it is and lets a person decide with the label in front of them, which is the
informed-consent position rather than the gatekeeping one. It also means the project must be able to explain itself:
`SECURITY.md` carries the takedown path, `/about` states the policy, and every source and app page has a Report link.
`blocked: true` is the fast lever when something must go.
