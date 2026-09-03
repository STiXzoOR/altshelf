---
title: TanStack Query for client data, and no tRPC
status: accepted
date: 2026-09-02
decision:
  Search-as-you-type and infinite lists use TanStack Query. tRPC is not used; the public API is plain route handlers
  with zod schemas.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

Server components and server actions already provide typed server calls, so tRPC would add a second RPC layer for the
same guarantee. What is genuinely client-side is incremental: typing into search, and paging a long list.

## Decision

Search-as-you-type and infinite lists use TanStack Query. tRPC is not used; the public API is plain route handlers with
zod schemas.

## Consequences

One typed path for server work and one small client cache for the parts that are really interactive. The public API
stays plain HTTP that anyone can call without a client library.
