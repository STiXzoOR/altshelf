---
title: Postgres on Neon, Drizzle, and an indexer on a cron
status: accepted
date: 2026-09-02
decision: Feed data is stored in Postgres on Neon through Drizzle, populated by an indexer running on a Vercel cron.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

The ecosystem survey found roughly a quarter of feeds offline at any moment and about forty per cent sending no CORS
headers. Fetching feeds from the browser at request time would produce a site that is broken for reasons no visitor can
act on.

## Decision

Feed data is stored in Postgres on Neon through Drizzle, populated by an indexer running on a Vercel cron.

## Consequences

A server-side fetcher and a store are mandatory, not an optimisation: pages render from the database and stay up while a
source is down. It also makes search, aggregation across sources and health tracking possible at all. The cost is a
database to migrate and a cron to keep honest.
