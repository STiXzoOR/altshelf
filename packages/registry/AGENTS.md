# @altshelf/registry

Extends the root `AGENTS.md`. Rules stated there are not repeated here.

## Identity

The curated list of sources: one JSON file per source, its schema, its loader and `pnpm registry:lint`. This is
the only gate on what appears on the site — a source exists because a maintainer merged a file here. It also holds
the declined list, so the discovery crawler never re-proposes something already refused.

This package is **not** a database and **not** a cache of feed content. It records a URL and a reviewer's judgement:
trust, flags, origins and whether the source is blocked. What the feed contains is the indexer's business.

## Public surface

The `exports` map: the schema, the loader and the lint. The registry files themselves are data, reviewed as data —
the JSON schema gives editors autocompletion and the lint enforces what the schema cannot.

The first entries were made from the 287 rows of the source-landscape research table, by `scripts/seed-from-table.ts`.

## When to use

Adding or editing a source entry, changing the schema, or changing what the lint checks and what the registry
workflow comments on a pull request.

## Before building

Read spec section 5 and `docs/patterns/registry.md`, which carries the review checklist. Slugs are public URL
segments and therefore permanent.

## Anti-patterns

- Trusting what a feed says about itself — its own `nsfw` field is a hint recorded in the pull request, never the
  flag, and no feed can raise its own trust.
- A submission or a crawler proposal arriving as anything other than `unverified`.
- Deleting a file to remove a source. Set `blocked` with a reason and a date so the record and the crawler both know.
- A slug that is not lowercase letters, digits and hyphens, or a URL that is not HTTPS.
- Under-flagging. The notice dialog is what a visitor gets instead of a surprise.
