---
title: Every page from the edge, rendered about once a day
status: accepted
date: 2026-10-19
decision:
  The store moves from the cookie into a hidden part of the path, so a response depends on its address alone and the
  edge can keep it until the next deployment. Links prefetch on intent. The mechanism is chosen by measurement in
  milestone 4e, Task 16a.
spec: docs/specs/2026-09-02-altshelf-design.md#72-rendering
---

## Context

Measured on production on 2026-10-19: every page answered `private, no-store` and missed the edge. A first byte took 0.4
to 0.6 s where a file at the edge took 0.22 s. One visit to Today made 72 renders, 71 of them prefetches. Rendering was
56 % of the bill before launch, and it grows with every reader.

ADR 0043 reads the store from a cookie, which makes every page dynamic.

## Decision

- The proxy or a config rewrite maps the store cookie onto a path segment the reader never sees.
- No page reads `cookies()` or `headers()`.
- Pages, API responses and share images are cached at the edge until the next deployment.
- Lists and cards prefetch when a pointer or a finger heads for a link. The tab bar and the sidebar prefetch on sight.
- Building production outside Vercel waits for the maintainer: it needs a deployment token and changes how production is
  deployed.

## Consequences

- This amends ADR 0043, which put the store in a cookie the page reads, and ADR 0044, which expected pages to be cached
  and did not make them so.
- A page is as fresh as the last deployment, which the daily index run asks for.
- The measurements and the chosen mechanism are recorded here by Task 16a.
