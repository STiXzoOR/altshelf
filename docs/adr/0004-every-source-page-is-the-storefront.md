---
title: Every source page is the full storefront
status: accepted
date: 2026-09-02
decision:
  Each source page in the hub is the App Store-style storefront rendered for that source, and the same application also
  deploys standalone for a single source.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

The storefront built for STiX Apps was the point of the original project. Rendering other sources as thin lists would
have made the hub feel like a directory wrapped around one good page, which is the opposite of what was wanted.

## Decision

Each source page in the hub is the App Store-style storefront rendered for that source, and the same application also
deploys standalone for a single source.

## Consequences

Every source gets the same quality of page, and a maintainer who wants their own storefront can deploy the project in
single-source mode instead of building one. The cost is that the storefront must work for feeds far messier than the one
it was designed against, which is why the parser tolerates variants and why milestone 4 gates on pixel parity.
