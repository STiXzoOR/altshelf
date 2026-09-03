---
title: react-hook-form with zod through shadcn Field
status: accepted
date: 2026-09-02
decision: Forms are react-hook-form with zod resolvers, rendered through shadcn's Field components.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

The submit flow needs client validation, server validation from the same schema, and labels, descriptions and errors
wired to the right elements for screen readers.

## Decision

Forms are react-hook-form with zod resolvers, rendered through shadcn's Field components.

## Consequences

One schema validates in the browser and again in the server action, and accessible markup is the default rather than
something to remember. The pattern is written down in `docs/patterns/forms.md` so the next form matches the first.
