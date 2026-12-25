# @altshelf/indexer

Extends the root `AGENTS.md`. Rules stated there are not repeated here.

## Identity

The only thing in this project that fetches a third-party feed. `index.yml` runs it once a day (ADR 0044): it walks the
registry, fetches each source under strict rules, parses with `@altshelf/core`, writes through `@altshelf/db` into the
snapshot, and records failures so a source that has been down for a week becomes an issue. The workflow publishes the
snapshot, and a deployment carries it to readers.

One request is not for a feed. `app-store.ts` asks Apple's lookup endpoint for the genre and the publisher of each app
the feeds carry, a hundred apps to a request and each app once a week. It goes through the same fetcher and is written
to the snapshot. A lookup that fails leaves the last answer in place, never fails the run, and has its reason counted in the report.

A run is **not** reachable from the site: nothing there starts one. The site uses the fetcher, the GitHub App and the
pull request's text, for a submission.

## Public surface

The `exports` map: the fetcher, the indexing run, and the health report. `test/msw` shares handlers that serve the
fixture corpus by URL, so other workspaces can exercise the real data path without the network.

Source lands in milestone 3 (spec section 11).

## When to use

Anything about fetching, scheduling, backoff, deduplication, canonical selection across sources, or health.

## Before building

Read spec sections 11 and 12. The fetcher's rules are security requirements with tests, not defaults: HTTPS only, DNS
resolved before connecting with private, loopback, link-local and metadata ranges refused, at most five redirects, a
16 MB cap, a 15 second timeout and a fixed User-Agent. The URLs come from strangers.

## Anti-patterns

- Relaxing a fetcher rule to make one source work.
- Fetching anywhere else in the codebase.
- Text from a feed or a server in a pull request or an issue without `inline` (`src/pull-request-body.ts`).
- Retrying a persistently failing source at full rate instead of backing off.
- A route on the site that starts a run.
