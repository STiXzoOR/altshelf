---
title: The catalogue ships with the deployment, and no page reads a database
status: accepted
date: 2026-09-07
decision:
  The catalogue is a SQLite file the indexer builds and the deployment carries. Every page reads it from the local
  filesystem, so no request touches a network database, nothing streams behind a skeleton, and a rendered page can be
  cached until the next deployment. Postgres and Neon leave the runtime entirely; the indexer keeps the same file as its
  own store between runs.
spec: docs/specs/2026-09-02-altshelf-design.md#72-rendering
---

## Context

§2 chose Postgres on Neon with the indexer on a Vercel cron, because a quarter of feeds are offline at any moment and 40
% send no CORS headers: a server-side fetcher and a store are mandatory. That reasoning is still right. What it did not
decide, and what was assumed, is that the store a page reads at request time must be the same store the indexer writes
to.

On 2026-09-07 Neon reported the project had used its whole monthly five-gigabyte transfer allowance in four days and
would refuse connections until it reset. The database is 32 MB. Nothing about the data is large; the transfer is the
same rows moving over the wire again and again. Production had served 12,902 requests to `/apps` and 11,575 to
`/sources` in a day across 12,998 distinct paths, each one a render that read the catalogue, with the cached reads
expiring hourly and the reader's store multiplying every cache key by four.

The same day the user asked why `apps.apple.com` navigates without a skeleton and we do not. Measured against Apple: a
click there fires one request, twenty kilobytes of JSON from a Fastly edge, and paints the destination's heading in 137
ms with no loading state and no JavaScript loaded. A click here fetched a payload plus two route chunks, showed
seventeen skeletons at 72 ms and the real content at 391 ms — on localhost, with no network at all. The skeletons are
not slow data; they are the Suspense fallbacks that exist so a page can start streaming before its database answers.

Both are the same fact from two directions: the page cannot render until a network database replies, so it must either
wait or show a placeholder, and it must ask again for every reader, every store and every hour.

A snapshot was measured before this was decided. The whole production catalogue — 285 sources, 6,304 apps, 3,307
catalogue rows, 8,916 versions, 599 news items — converts to a 13 MB SQLite file, three megabytes compressed, built in
207 ms. Reading it costs nothing worth a boundary: the home shelves in 0.4 ms, a source's 1,440 listings in 2.6 ms, an
app's carriers in 0.15 ms, and full-text search through FTS5 in 0.03 ms. Node 24 carries `node:sqlite` in the standard
library, so no native module ships, and Drizzle's `sqlite-proxy` driver runs the existing query builder over it.

## Decision

The catalogue is a file, and the file ships with the code.

The indexer runs on a schedule in GitHub Actions rather than on a Vercel cron. It downloads the snapshot it wrote last
time, fetches the feeds it is due to fetch — conditionally, as it already does, so an unchanged feed costs a 304 —
writes the result into a new snapshot, publishes it, and asks Vercel for a deployment. The snapshot is both what the
site reads and what the indexer remembers: etags, last-modified dates and health history live in it, so a feed that is
down at build time keeps the copy that worked.

The web application opens that file read-only and memory-mapped at module scope and queries it directly. There is no
`use cache` around a catalogue read any more, because a file already in the page cache is faster than the cache that
wrapped it. There are no Suspense boundaries around data and no `loading.tsx` for it, because nothing is slow enough to
need one: a page renders whole or not at all.

Cache Components goes with them. It is the feature those boundaries existed for — stream early, cache what is slow — and
with the catalogue in a local file it has nothing left to do; it also forbids the plain dynamic rendering a page that
reads a cookie now wants. Turning it off is what actually removes the skeleton: measured after, a click paints the
destination's heading in 111 ms with no intermediate state, against Apple's 137 ms and our own 391 ms behind seventeen
skeletons the day before.

The reader's store stays a cookie (ADR 0043) and stays a server-side filter, but middleware rewrites the request to an
internal path carrying the store, so each of the four stores is its own cache entry rather than a reason the page cannot
be cached at all.

Postgres, Neon, the Drizzle Postgres schema, its migrations and the PGlite test harness are removed. The schema is
rewritten for SQLite: arrays and `jsonb` become JSON text read with `json_each`, the generated `tsvector` and its GIN
index become an FTS5 table, and the trigram similarity that gave typo tolerance becomes a scan over the catalogue's
three thousand names, which costs a millisecond.

## Consequences

A reader gets a whole page. No skeleton, no streamed hole, and a navigation that fetches one payload from a CDN entry
that survives until the next deployment.

The bill goes to zero. There is no database to transfer from, and the only egress is the snapshot, downloaded once per
build.

Data is as fresh as the last indexer run rather than as fresh as the last cache expiry. The cron already ran every six
hours and `revalidateTag` only ever moved data that the same run had just written, so nothing is lost in practice; what
changes is that freshness now requires a deployment, and a deployment is what the indexer triggers.

The build depends on the snapshot being reachable. A build that cannot fetch it fails rather than shipping an empty
site, and the previous deployment keeps serving.

That silence has a cost: from 2026-12-15 to 2026-12-23 every build failed, the site served the catalogue of the 13th,
and every index run was green, because a deploy hook answers when a build is queued. A scheduled run now ends by asking
`/api/health` for the date of the catalogue it published, and fails when the site does not report it in fifteen minutes.

Amended 2026-12-23: production is built in Actions by `deploy.yml` and deployed to Vercel prebuilt, on a push to `main`
and after the daily index run. A failed build is now a failed run, in the place people look. Nothing asks Vercel to
build production, and nothing here holds a Vercel token: the OIDC policy `altshelf-production` trusts that one workflow
on `main`. The deployment's secrets stay on Vercel, so the build skips their validation and `/api/health` answers 503
when one is missing. The deployment names itself, because Vercel's skew protection cannot name one it did not build. It
is not cheaper: builds were $0.70 of the project's $10.96 in the thirty days before, and Vercel bills four CPU minutes
to receive a finished build against four to eight to make one. The reason is that a failure is seen.

Amended 2026-12-24: the date is not enough after a push, where the old deployment carries the same catalogue, so
`/api/health` names its deployment and the run waits for its own. What the file holds of a source that is offline exists
nowhere else, so a run starts empty only when GitHub says there is no published file, and the release keeps the file
each run replaces as `catalogue-previous.db`.

While this repository is private the snapshot's release is private with it, so a build needs a GitHub token in its
environment to download one — verified on 2026-09-08: an anonymous request for the asset answers 404, an authenticated
one returns the file. When the repository becomes public that requirement goes away on its own.

Amended 2026-12-27: it is public, and `pnpm snapshot:pull` needs no token. A build still uses the one it has.

Feed size is now a deployment concern. Thirteen megabytes is nothing against Vercel's 250 MB function limit, but a
catalogue ten times this size would need the snapshot split per route or moved behind a query service. The number is
recorded here so the next person knows what was measured rather than guessed.

Writing is gone from the runtime. Nothing in the web application wrote to the database except the indexer, which no
longer runs there; submissions were always pull requests, and the duplicate check they make reads the snapshot.

An ordinary contributor needs the snapshot to run the site. `pnpm snapshot:pull` fetches the published one and
`pnpm snapshot:build` makes one from a handful of feeds, so a clone is a minute from a working site rather than a
Postgres install away.
