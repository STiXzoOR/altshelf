---
title: The Luma shadcn style with Hugeicons
status: accepted
date: 2026-09-02
decision: The UI package is initialised from the shadcn Luma style, and Hugeicons is the icon set. Lucide is banned.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

Luma is the round, spacious shadcn style, which is the closest starting point to the iOS surfaces the storefront
imitates. Hugeicons was already the icon set used through the predecessor’s later milestones; Lucide arrives as a shadcn
default and would silently mix two icon vocabularies.

## Decision

The UI package is initialised from the shadcn Luma style, and Hugeicons is the icon set. Lucide is banned.

## Consequences

The default components already sit near the target design, so less is fought against. The icon rule is enforced, not
documented: `no-lucide` fails on any import of `lucide-react`. `packages/ui/src/components/icon.tsx` is the single
wrapper every icon goes through.
