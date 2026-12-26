---
title: A crawler's page is not kept, and it is asked to read each page once
status: accepted
date: 2026-12-26
decision:
  Crawlers are led to a copy of each publisher's page that is rendered per request, which the edge keeps for nothing,
  and never write to the store that is paid for by the write. `robots.txt` asks them to leave a publisher's page in
  another language alone, and the share images. Search engines and link previews are asked for neither.
spec: docs/specs/2026-09-02-altshelf-design.md#72-rendering
---

## Context

The redesign went live on 25 December 2026. From that morning to the next evening the site cost $15.59, where the days
before it had cost $0.22 and $0.91. ISR writes were $8.28 of it: 2.07 million units.

Vercel's firewall says who came. In 25 hours there were 5.4 million requests, and 5.0 million of them were one
crawler's, Exa's, which opens each page in a real browser. Among the requests for publishers' pages, their images and
the router's updates, by everybody, 233,000 were for a page in another language and 30,000 for one in English. Two
crawlers asked for 69,000 share images, and drawing those asked the image route for most of the 42,567 pictures it
resized ($2.27).

ADR 0050 had counted the addresses, put a full crawl at $3.70, and said when to come back: if the writes rise by the day
and not with the readers. The writes alone were more than twice that, before the crawl was known to be whole. A kept
page is several files, each rounded up to a unit of its own: the document (7 units after gzip), the router's copy (4)
and the parts it fetches ahead. That is some 19 units, where ADR 0050 took 8.

What each way of keeping a page costs, for one page, at the prices of that day:

| Way                                             | Rendering and transfer | Writing  |
| ----------------------------------------------- | ---------------------- | -------- |
| A (ADR 0048), kept in Vercel's durable store    | about $0.00001         | $0.00008 |
| B (ADR 0048), kept by the edge, by its own name | about $0.00001         | nothing  |

ADR 0048 chose A over B for one reason: the router says which page a reader comes from, so under B a navigation is
rendered once for every page it can be made from. A crawler does not navigate. It opens addresses.

## Decision

- **A crawler gets B.** `lib/store-routes.ts` leads a user agent that calls itself a bot, a crawler or a spider, and
  Facebook's two, to `crawled/`, where each of the seven kinds of publisher's page is the reader's own page with
  `dynamic = 'force-dynamic'`. The edge keeps the document until the next deployment, and the router's answers for a
  minute, as it does for the pages that read a query.
- **A reader keeps A.** Nothing changes for them, in speed or in content.
- **`robots.txt` asks every crawler** not to read `/<language>/apps/`, `/<language>/sources/` and `/<language>/news/`,
  for the five languages that are not English, nor any share image.
- **Whoever shows people the page is asked for neither:** Google, Bing, Apple and DuckDuckGo, which learn from the
  translated page that the English one stands for it, and the previews of the chats and networks, which need the page in
  the language of the link, and its picture.
- `crawled` is no part of any address. `readerPath` takes it out, as it takes out the store.

## Consequences

- This amends ADR 0048 (a second way for the same page) and ADR 0050 (there is a rule in `robots.txt` now, and it spares
  the previews that kept it out).
- A new page for a publisher's words needs its copy under `crawled/`. `crawled-pages.test.ts` fails without it.
- The edge may drop what it keeps, where the durable store does not. A crawler then costs another render, about an
  eighth of what a write costs.
- A crawler that calls itself a browser is a reader, and what it opens is kept and paid for.
- Exa's crawler is refused by a rule in the firewall since 26 December 2026. With this in place it could be let in
  again.
