---
title: Next.js App Router with Tailwind 4 and shadcn
status: accepted
date: 2026-09-02
decision: The application is Next.js App Router with React and TypeScript, styled with Tailwind 4 and shadcn.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

The hub must render tens of thousands of pages across every source, take a submission through a server action, and stay
fast on a phone. shadcn is copy-in rather than a dependency, which matters because every component has to bend to the
App Store anatomy rather than a library’s idea of a card.

## Decision

The application is Next.js App Router with React and TypeScript, styled with Tailwind 4 and shadcn.

## Consequences

Server rendering with cache components makes the page count affordable, and server actions give the submit flow a typed
call with no API layer. Owning the component source means upstream fixes do not arrive automatically — `docs/ui-drift/`
is the ledger that keeps deliberate divergence visible.
