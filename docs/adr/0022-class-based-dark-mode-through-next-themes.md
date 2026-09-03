---
title: Class-based dark mode through next-themes
status: accepted
date: 2026-09-02
decision: Dark mode is the `.dark` class applied by next-themes, and tokens are declared as `:root` and `.dark` pairs.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

shadcn declares its tokens this way, and the design values being ported were authored as light and dark pairs. A
media-query-only scheme would also make an explicit user choice impossible.

## Decision

Dark mode is the `.dark` class applied by next-themes, and tokens are declared as `:root` and `.dark` pairs.

## Consequences

One declaration pattern for both shadcn’s tokens and ours, and a visitor can choose a scheme rather than inheriting the
operating system’s. The preference script that avoids a flash of the wrong theme runs inline, which is why the Content
Security Policy gives it a nonce.
