---
title: react-hook-form with zod through shadcn Field
status: accepted
date: 2026-09-02
decision:
  Forms are react-hook-form, rendered through shadcn's Field components. The server parses with zod; the browser checks
  the same shared rules without it (amended 2026-12-23).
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

## Amended 2026-12-23: the browser checks without zod

The server action alone parses with the zod schema. The browser checks the same rules by hand and hands react-hook-form
the result as its resolver, so there is no resolver package. The patterns, the limit and the words are said once, in
`apps/web/modules/submit/rules.ts`, and the schema and the check both read them.

The schema on `zod/mini` and `@hookform/resolvers` came to 16.66 KB gzipped of the client JavaScript, for four fields.
That is the bundle cost ADR 0027 asks for before a library is refused. The check is one short file. It is a second
implementation, which can drift, so a test runs it and the schema over the same 58 submissions and expects the same
fields refused, in the same words, and the same values sent on.

The server is still the last word: it parses every submission, whatever the browser made of it. The rest of the decision
stands.
