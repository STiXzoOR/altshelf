---
title: Takumi for Open Graph images
status: accepted
date: 2026-09-02
decision: Open Graph images are rendered with Takumi, using ogimagecn-style components.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

Every source, app and news item wants a share image. Generating them from React components keeps them in the design
system rather than in a separate design file.

## Decision

Open Graph images are rendered with Takumi, using ogimagecn-style components.

## Consequences

Share images use the same tokens and typography as the site, and a token change reaches them. Takumi is a native
renderer with the `next/og` API, so the component model is familiar and the cost per image is low.
