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
- A source is offered only to the stores that take it. Every client but LiveContainer looks at each app in a source
  before it adds it, and refuses the whole of it for one app that is not for it. The Get that goes through the source
  asks the same function, `canAddSource`.

  | Client           | Refuses a source with                     | Read in                               |
  | ---------------- | ----------------------------------------- | ------------------------------------- |
  | AltStore PAL     | an app that has no marketplace identifier | branch `marketplace`, 2.3.12          |
  | AltStore Classic | an app that has one                       | branch `classic`, 2.3.1               |
  | SideStore        | an app that has one                       | 0.6.2, 0.6.3 and 0.7.0-alpha          |
  | Feather          | an app that has one, unless it is blank   | `claration/feather` `main` and 2.10.1 |
  | LiveContainer    | nothing: it does not read the identifier  | 3.8.0                                 |

  AltStore and SideStore do it in `FetchSourceOperation.verify`, Feather in `ASRepository.App.init`. All of it is from
  their code, and none of it was tried on a device.

- An app that installs as PAL counts as one with an identifier. A row written before identifiers were kept has none
  until its feed is read again, and a source that no longer answers keeps such rows.
- Feather's links are https only.
- Classic is addressed as `altstore-classic://`, which it answers from version 2.2.

## Consequences

- A source that holds both kinds of app can be added to LiveContainer alone, and its apps reach only the stores that
  take the app itself. No source in the corpus or the catalogue was one on 2026-12-24.
- This amends ADR 0043's list of values. The rest of it stands until ADR 0048 moves the store into the path.
- `altstore` is renamed `altstore-classic` in `@altshelf/core`, which is a breaking change carried by a changeset.
- A Classic older than 2.2 does not answer the new address.
