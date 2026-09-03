---
title: DESIGN.md as the design system document, generated and published
status: accepted
date: 2026-09-02
decision: `DESIGN.md` at the repository root follows Google's DESIGN.md specification. Its token frontmatter is generated from `globals.css`, it is linted and diffed in CI, and it is published at `altshelf.app/design.md` beside `brand.css`.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

Agents and contributors both need the design system before touching an interface, and a hand-maintained design document
drifts from the stylesheet within weeks. Vercel publishes its own design.md for exactly this reason.

## Decision

`DESIGN.md` at the repository root follows Google's DESIGN.md specification. Its token frontmatter is generated from
`globals.css`, it is linted and diffed in CI, and it is published at `altshelf.app/design.md` beside `brand.css`.

## Consequences

The tokens in the document cannot disagree with the tokens in the code, because a test regenerates the frontmatter and
fails if the committed file differs. Anyone — including an agent with no access to the repository — can load two URLs
and build something on-brand. The cost is a generator to maintain, and a rule that the frontmatter is never hand-edited.
