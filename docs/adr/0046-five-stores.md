---
title: Five stores, and an unambiguous address for Classic
status: accepted
date: 2026-10-19
decision:
  Feather and LiveContainer join PAL, Classic and SideStore. Get sends the app itself to Feather and LiveContainer, and
  adds the source everywhere else. `altstore-classic://` replaces `altstore://`, which PAL also claims.
spec: docs/specs/2026-09-02-altshelf-design.md#73-client-state-contract
---

## Context

ADR 0043 gave the reader four stores. Feather and LiveContainer read the same feeds and take the same archives, and
readers use them. The user's answer on 2026-10-19 was "yes of course".

`altstore://` opens whichever AltStore the phone picks when both are installed.

## Decision

- `STORE_IDS` is `pal`, `classic`, `sidestore`, `feather`, `livecontainer` (redesign §7.2).
- A store's Get mode is `source` or `install`. Feather and LiveContainer are `install`.
- Feather refuses a source that holds a PAL app, so AltShelf never offers it one, and Feather's links are https only.
- Classic is addressed as `altstore-classic://`, which it answers from version 2.2.

## Consequences

- This amends ADR 0043's list of values. The rest of it stands until ADR 0048 moves the store into the path.
- `altstore` is renamed `altstore-classic` in `@altshelf/core`, which is a breaking change carried by a changeset.
- A Classic older than 2.2 does not answer the new address.
