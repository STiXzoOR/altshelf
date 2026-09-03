---
title: Base UI Drawer for phone sheets, and no vaul
status: accepted
date: 2026-09-02
decision: Phone sheets use Base UI Drawer. `vaul` is banned.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

vaul is the usual answer for iOS-style sheets, but it depends on Radix Dialog — which would reintroduce the primitive
library this project deliberately does not use.

## Decision

Phone sheets use Base UI Drawer. `vaul` is banned.

## Consequences

One primitive library, with no second focus trap or portal implementation arriving through a transitive dependency. The
`no-radix` rule lists `vaul` explicitly so the reason is visible at the point of failure rather than only in this
record.
