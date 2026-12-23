---
title: A category and labels for every app, decided once at index time
status: accepted
date: 2026-10-19
decision:
  The indexer decides each catalogue app's category from a registry override, the feed, another source, the App Store's
  genre and keywords, in that order. An app shows the labels of the copy AltShelf recommends; every other copy shows its
  own.
spec: docs/specs/2026-09-02-altshelf-design.md#9-notices-sensitive-content-settings-reporting
---

## Context

In the snapshot of 2026-10-18, 3,359 of 3,711 apps were filed under "other", because most feeds never say. The user: "we
should have proper categories and labels for all".

Labels had a second problem. An app's labels were the union of the flags of every source that carries it, so the
official Delta was labelled "Tweaked · Jailbreak" because other sources carry changed copies.

## Decision

- The category is decided in the indexer, first match wins (redesign §7.8). Pages read one value.
- The App Store lookup is an indexer fetch, cached in the snapshot. No page and no browser asks Apple anything.
- Whether an app is an emulator is decided in the same place. Emulators are a shelf and a list inside Games, not a
  category, because a feed cannot file an app under one.
- An app's labels are the labels of its recommended copy. A label belongs to a copy, so every copy in "Available from"
  carries its own (approved on 2026-12-23).
- A feed's own `nsfw` is kept and labels its apps Mature at once.
- The indexer proposes flags and never applies them (ADR 0001).

## Consequences

- This amends spec §9: labels no longer come only from reviewed flags, and no longer join across sources.
- Only Mature blurs anything. The other labels inform.
- A wrong category is corrected by a pull request against the registry's overrides.
- What stays "other" says so.
