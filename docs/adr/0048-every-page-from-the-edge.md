---
title: Every page from the edge, rendered about once a day
status: accepted
date: 2026-10-19
decision:
  The store moves from the cookie into a hidden part of the path, so a response depends on its address alone and the
  edge can keep it until the next deployment. Config rewrites name the store, not the proxy. A page is rendered the
  first time it is asked for and kept; the three pages that read a query are kept by a header. Links prefetch on intent.
spec: docs/specs/2026-09-02-altshelf-design.md#72-rendering
---

## Context

Measured on production on 2026-10-19: every page answered `private, no-store` and missed the edge. A first byte took 0.4
to 0.6 s where a file at the edge took 0.22 s. One visit to Today made 72 renders, 71 of them prefetches. Rendering was
56 % of the bill before launch, and it grows with every reader.

ADR 0043 reads the store from a cookie, which makes every page dynamic.

### What was measured

On 2026-12-23, on one preview deployment, from a connection that enters at `fra1` while functions run in `iad1`. Three
throwaway pages listed the sources of the store in their path, each reached once through the proxy and once through a
config rewrite. The time is from the end of the TLS handshake to the first byte. A static file, `/robots.txt`, took 74
ms.

| Page                                                 | Second request | Through the proxy | Through a config rewrite |
| ---------------------------------------------------- | -------------- | ----------------- | ------------------------ |
| Today's pages, reading the cookie                    | `MISS`         | 374–697 ms        | —                        |
| Prerendered at build (A)                             | `HIT`          | 177–325 ms        | 76–108 ms                |
| Rendered on the first request and kept (A, no build) | `HIT`          | 196–274 ms        | 78–142 ms                |
| Rendered per request, `Vercel-CDN-Cache-Control` (B) | `HIT`          | 208–507 ms        | 77–88 ms                 |

- **The store.** Every mechanism, by either route, answered `pal` with 57 sources and `all` with 285 at the same
  address, and answered `all` again afterwards from its own entry. The cache is keyed on the rewritten path.
- **The proxy runs before the cache, so a hit pays for it.** It added 100 to 200 ms, against the 10 ms that would have
  let it stay. The function hop in `x-vercel-id` decided nothing: a hit on a page that a function once rendered still
  names `iad1`.
- **A navigation inside the site.** The router says which page it is on, and Next answers a per-request page (B) with
  `Vary: next-router-state-tree`. The first request from each of two pages was a `MISS`, so each cost a render. A kept
  page (A) was a `HIT` from both, and from the entry the document had already made.
- **The query.** B keeps `?q=x` and `?q=y` apart, each a `HIT` on its second request.
- **The browser's header.** Under B Vercel sends the page's own `private, no-store` to the browser, whatever the config
  says. Only the edge obeys the config.

### What was built, measured

On 2026-12-23, on the preview of e9a460b. The time is from the end of the TLS handshake to the first byte, each request
on a connection of its own, two requests per page after the one that filled the cache.

| Page                          | Before             | After            |
| ----------------------------- | ------------------ | ---------------- |
| `/`                           | `MISS`, 374–697 ms | `HIT`, 80–87 ms  |
| `/apps/com.rileytestut.Delta` | `MISS`, 374–697 ms | `HIT`, 84–91 ms  |
| `/news`                       | not measured       | `HIT`, 88–166 ms |
| `/sources`                    | `MISS`, 374–697 ms | `HIT`, 95–181 ms |
| `/apps`                       | not measured       | `HIT`, 90–119 ms |
| `/apps?q=delta`               | not measured       | `HIT`, 90–166 ms |
| `/api/v1/search?q=delta`      | not measured       | `HIT`, 79–377 ms |
| `/robots.txt`, a file         | `HIT`, 74 ms       | `HIT`, 74–86 ms  |

- **One reader's store is never another's.** `/` and `/sources` were asked for as PAL, Classic, Feather and every store
  in turn, twice. Each answer came from its own entry and was the same both times. Classic and Feather list the same
  apps, because both install the `ipa` kind; the others differ. No link or form carried a store. `preferences.spec.ts`
  repeats this in both browsers.
- **A Today visit** makes at most eight page requests besides the document, where it made 71.
- **The build** took 23 s where it took 25 s, in the same workflow.
- **Not measured yet:** that an address kept by one deployment is a `MISS` on the next.

## Decision

- **Routing: config rewrites.** `next.config.ts` maps the store cookie onto a path segment the reader never sees, one of
  six values. The proxy is left with what a rewrite cannot do, choosing a language, and its matcher runs it only for a
  request it is going to redirect.
- **Mechanism: A, without the build.** A page is rendered the first time it is asked for and kept until the next
  deployment. It is not B, although B hits, because B renders a page once for every page a reader came from, and once
  more for the document. Nothing is enumerated at build, so the build stays as long as it was. A crawler is the
  exception, because it does not navigate: it gets B (ADR 0052).
- **B for the pages that read a query**, which cannot be kept by path: `/apps` (`q`, `sort`, `category`, `source`,
  `trust`, `flags`), `/sources` (`trust`, `page`), `/sources/<slug>/apps` (`q`, `page`). Splitting each into a kept
  front and a rendered rest was considered. The two would be different pages to the router, so clearing the search field
  would replace the field under the reader's cursor.
- **An answer that can carry an error is kept for a minute.** The edge keeps a 200 and never a 500, and Next answers the
  router's request with a 200 even when the render failed (amended 2026-12-23, after review). On the query pages a
  document is kept until the next deployment and anything else for 60 seconds. Every document waits for its metadata
  (`htmlLimitedBots`), because Next streams metadata after the 200. The A pages need none of this: Next answers their
  failed render with a 500.
- **A list's order and page are its path** (amended 2026-12-24, after review). `/categories/utilities` is the most
  carried first, then `/categories/utilities/recent`, `/categories/utilities/name` and `/categories/utilities/recent/2`,
  and `/games/recent` in the same way. As a query they made the category a B page, and `?page=9999` or `?utm_source=…`
  would each have been a render and a copy for a year. As a path they are A: a few addresses, each kept once, and what
  stands behind a `?` falls on the one copy. An order spelled out where it goes without saying, and page 1, are a 308 to
  the one address. An unknown order and a page past the end are a 404. A page only the reader's store does not reach
  shows that store's last one, because the store is no part of the address (ADR 0043).
- No page reads `cookies()` or `headers()`. A kept page declares `dynamic = 'error'`, so one that tries fails instead of
  being kept for the wrong reader.
- Pages, API responses and share images are cached at the edge until the next deployment.
- Lists and cards prefetch when a pointer or a finger heads for a link. The tab bar and the sidebar prefetch on sight.
- Production is built outside Vercel since 2026-12-23 (ADR 0044's amendment).
- The store's cookie is written by a script, and Safari ends such a cookie after seven days. So the browser's storage
  records the store as well, and each visit begins by writing the cookie again for its full year. When it is gone, the
  record brings it back and the page is asked for again, so the first page of that visit is every store's for a moment.
  When the two differ, the kept pages are dropped. Where several tabs open at once, each compares its own page's store
  with the cookie, and asks again if it is another. One limit is accepted: a page opened without the cookie and left
  before its script ran stays kept as every store's, and is shown without a network until it is opened again with one.
  Dropping every kept page would prevent it, and would cost the reader all of them each time the cookie ends. Another is
  accepted too: a page opened before the worker is installed, in a tab then left, is kept only once it is opened again.
  Only the page reads either; the service worker does not (amended 2026-12-24).

## Consequences

- This amends ADR 0043, which put the store in a cookie the page reads, and ADR 0044, which expected pages to be cached
  and did not make them so.
- A page is as fresh as the last deployment, which the daily index run asks for. Nothing on a page may be worded
  relative to now.
- The first reader of a page after a deployment waits for its render, 0.4 to 0.9 s.
- A client navigation to one of the query pages is kept once per page it is made from, and for a minute. A second reader
  who makes the same one within the minute gets a hit; after it, the navigation is a render, as it was before this
  record. Their documents, and every other page, lose nothing.
- The proxy no longer sees every request, so three things it did are gone: the `Link` header that announced each page's
  other language (the sitemap still does), the cookie that remembered a language from a link that was only followed, and
  the header that told a page its locale. Every page and every `generateMetadata` calls `setRequestLocale`.
- A share image's address is its page's with `opengraph-image` after it, in the page's language, and the store is
  nowhere in it (amended 2026-12-23). Next would write the place of the file in the tree, so every page names its image
  itself and a rewrite maps the address to `all`, whatever the cookie says. The files stand outside `(hub)`, because
  inside a route group Next adds a hash to the address.
- A share card drawn without an icon that did not come is kept for 60 seconds, and a whole one until the next
  deployment.
