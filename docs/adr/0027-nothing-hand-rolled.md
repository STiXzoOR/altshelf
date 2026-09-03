---
title: Nothing hand-rolled that a library does properly
status: accepted
date: 2026-09-03
decision:
  Where a maintained library does a job properly, use it; write the code only when no library provides it, or when the
  library would cost more in bundle than the code it replaces.
spec: docs/specs/2026-09-02-altshelf-design.md#0-decisions-made-in-the-design-conversation
---

## Context

Milestone 2 hand-wrote four things a library already does: an ISO date parser, the oklch and sRGB colour-space
conversions, a glob-to-RegExp translator, and an XML property-list parser. Each was tested and each passed, and each was
a liability anyway. The colour conversions were transcribed matrices no reviewer could check by eye. The date parser
silently accepted `2026-13-45` until a test was written for it. The plist parser handled the six tags the fixtures
contained and would have failed on the seventh.

The counter-argument is bundle weight, and it is a real one for a package the web app ships to a phone.

## Decision

Use the library. Write the code only when no library provides it, or when the library would cost more in bundle than the
code it replaces.

Every dependency added under this rule carries, in the spec section that introduces it, what it does and why writing it
would have been worse. A dependency refused on bundle grounds is recorded the same way: which library was considered and
what it would have cost.

The bundle test applies to what reaches a browser. `@altshelf/cli` runs on a maintainer's machine, so its budget is
generous; `@altshelf/core` is bundled by the web app, so its four runtime dependencies are enumerated in spec §4 with a
reason each.

## Consequences

Dates are Day.js and zod, colour spaces are culori, globs are picomatch, property lists are `plist`, image headers are
`image-size`, class merging is `cn`. Around 350 lines of transcribed or invented logic left the repository, and what
remains is code this project actually has an opinion about.

The rule is enforced by review rather than by a lint rule, because "should this have been a library" is a judgement.
What is enforced is the record: `apps/web/__tests__/conventions/published-packages.test.ts` fails if `@altshelf/core`
grows a runtime dependency the spec does not name, so a bundle decision cannot be made quietly in a manifest.
