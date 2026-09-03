---
title: Origins record every directory a source was found in, including the aggregators
status: accepted
date: 2026-09-03
decision:
  The `origins` enum lists every directory the source-landscape survey drew from, rather than collapsing the ones the
  spec did not anticipate into `seed`.
spec: docs/specs/2026-09-02-altshelf-design.md#5-registry-altshelfregistry
---

## Context

Spec §5.1 enumerated ten `origins` values while the design conversation was still ahead of any real data. When milestone
3 came to seed the registry from `docs/research/2026-09-02-source-landscape/sources-table.md`, the table turned out to
record provenance with fourteen tokens, and the eight the enum had never heard of were not a long tail:

| Token              | Rows |
| ------------------ | ---- |
| `ipasearch`        | 213  |
| `zeejb`            | 12   |
| `luh-99`           | 10   |
| `altsource-viewer` | 9    |
| `onejailbreak`     | 8    |
| `altstore.io`      | 7    |
| `idevicecentral`   | 2    |
| `sidestore-docs`   | 1    |

`ipasearch` alone accounts for 213 of the 287 rows, because it is the largest third-party index of AltStore-format
sources and the survey used it as a starting point. The enum's ten values cover the first-party lists — AltStore's own
trusted and PAL lists, SideStore's defaults, the Mastodon explore directory, awesome-altstore — plus the two routes a
source takes into the repository afterwards, `submission` and `seed`.

The alternative on the table was to map the six tokens that already matched and record the rest as `seed`. That is
smaller and needs no spec change, but `seed` means "this arrived when the registry was first populated", which is a fact
about this repository rather than a fact about the source. It would have thrown away the only record of where 274
sources actually came from.

The cost of throwing it away lands in milestone 6. The discovery crawler drops a candidate that is already in the
registry, in `declined.json`, or in an open pull request — but it also recomputes `origins` for existing entries and
includes those diffs. A crawler that reads ipasearch and finds 213 sources whose entries claim they came from `seed`
cannot tell that it has seen them before through that route, and proposes the diff every week.

## Decision

`origins` enumerates every directory a source has been observed in, first-party or not. The eight tokens above are added
to spec §5.1 alongside the ten already there. `altstore.io` is spelled `altstore-io` in the enum, because a dot inside
an enum value is a needless escaping problem in JSON Schema, zod and SQL alike.

An origin is provenance and never endorsement. Appearing in ipasearch says only that ipasearch listed the source; it
carries no weight in `trust`, which stays the reviewer's alone, and no weight in `flags`. A source found only through an
aggregator is still seeded as `unverified`.

Every seeded entry also carries `seed`, because that is how it entered this repository, and the two facts — where it was
found, and how it got here — are both worth keeping.

## Consequences

This makes the milestone 6 crawler's job possible: it can compare what a directory lists today against what the registry
records having seen there, and propose only the difference.

It makes the enum longer and it will grow again. That is the intended shape — a new directory is a new value and a
one-line pull request, not a reason to reach for a free-text field. A free-text `origins` would be unlintable, and
`altshelf registry lint` checking a closed set is what stops a typo becoming a permanent second spelling.

Enforced by `registryEntrySchema` in `packages/registry/src/schema.ts`, whose `ORIGIN_VALUES` union is the single
definition; the JSON Schema at `packages/registry/schema/source.schema.json` is generated from it, so an editor offers
the same closed set a reviewer's lint will.
