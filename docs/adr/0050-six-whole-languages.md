---
title: Six whole languages, and one address for a publisher's words
status: accepted
date: 2026-12-24
decision:
  AltShelf speaks English, German, Greek, Spanish, French and Brazilian Portuguese, and a language is offered only when
  every word is there. A page of the site's own words has an address in each language. A page of a publisher's words
  names the English address in every language, and the sitemap has no other.
spec: docs/specs/2026-09-02-altshelf-design.md#18-localisation
---

## Context

German was a partial catalogue. It proved the routing, and grew until a missing sentence read as a fault. §18.2 waited
for speakers to send whole translations, and none came. The maintainer decided on 2026-12-24 that the project writes six
languages itself.

Until now a language as a whole was announced to search engines or was not, on the day its last word came
(`i18n/offered.ts`). With six whole languages that rule would announce everything six times. Counted in the production
snapshot of 2026-12-23, in every store and without searches:

| Pages                                                     | In one language | In six  |
| --------------------------------------------------------- | --------------- | ------- |
| Our words: the front pages, the lists and their pages     | 307             | 1,842   |
| A publisher's: apps, versions, sources, their news, story | 27,050          | 162,300 |

A publisher's page in another language is the same text between other buttons. Google files such pages as duplicates and
picks one itself. Each is also a render the first time a crawler asks, and a copy to keep until the next deployment.

## Decision

- **One list.** `LANGUAGES` in `i18n/routing.ts` holds each language with its own name for itself. Routes, rewrites,
  edge headers, offline pages, the sitemap, the footer and the settings follow from it. The proxy's matcher is the one
  exception, because Next reads it without running it, and a test compares it with the list.
- **Whole or not at all.** `catalogues.test.ts` fails for a key too few or too many, for a message that cannot be read,
  and for one that takes other values, tags or counts than the English one.
- **Who gets which.** A browser that names one of the five before English is sent there. A regional form counts for its
  language: `es-419` is Spanish, and `pt-PT` is Portuguese, though ours is Brazilian. The reader's own choice wins. It
  is a cookie for a year, where `next-intl` would forget it when the browser closes.
- **The address of a page.** `addressesOf` in `i18n/offered.ts` decides by the page and not by the language. What stands
  under `/apps/`, `/sources/` and `/news/` is a publisher's and has the English address; everything else has one in each
  language. The canonical link, the structured data and the sitemap all ask it. Every page with several addresses names
  them all in its head, the further pages of a list too, and `x-default` for the address that sends a reader on to
  theirs. The sitemap says the same of the pages it has, which are the first of each list.
- **A few apps have translated words.** Some feeds carry their texts in several languages, and the pages use them: in
  the snapshot of 8 September, ten apps in Brazilian Portuguese, and six each in German, Spanish and French. Those pages
  too are announced in English alone. One rule for all is worth more than a search result for ten apps.
- **What a chat shows** is the page in the language it was shared in: `og:url` is the page's own address, and not the
  canonical one. Facebook follows it and takes the title, the text and the picture from the page it leads to.
- **Share images** are in the language of the address, for a publisher's page too, because whoever shares a page shares
  it to people who read as they do. Where the renderer's fonts lack a letter of the site's own words, the image is the
  English one. The letters decide it, not a list. For Greek, Noto Sans is in the repository, cut to 26 KB for each of
  two weights; only the server reads it.
- **The manifest** stays one, in English: a browser reads it once, when the site is installed.

## Consequences

- This amends ADR 0028 and §18.2: the project writes these translations, and corrections by speakers are welcome.
- A new English sentence needs five translations in the same pull request, or the test fails.
- A canonical link does not stop a crawler from following the links of a Greek page to Greek app pages. Four more
  languages are 109,428 more addresses that can be asked for. One crawl of all of them within one deployment is about
  $3.70 at the prices of 2026-12-24: $0.16 of functions, at the $1.43 per million invocations that 16 to 25 December
  cost, and $3.50 of ISR writes, at 8 units of 8 KB for a page of 57 KB compressed. The readers of today, about 120 page
  views a day, cost at most $0.12 a month if every one of them were the first at its page.
- The index run deploys every day, and a new deployment has kept nothing. A crawler that covers all of it daily would
  cost $3.70 each day, about $110 a month. That is the most it can be and no forecast: what crawlers do is not known.
  Every page has the links to its other languages in its markup, so each English app page would lead to five more. On a
  publisher's page those links are `nofollow`, which asks and does not forbid. There is no rule in `robots.txt`: a
  chat's crawler that keeps to it would have no card. **After the launch,** watch the ISR writes and the invocations of
  the addresses under `/de`, `/el`, `/es`, `/fr` and `/pt-BR` for a week. If they rise by the day and not with the
  readers, this decision is the one to take up again. (It was, on the day after the launch: ADR 0052.)
- The service worker keeps the offline page of every language when it is installed, which is now six.
- `next-intl` writes the reader's choice with a script, and Safari ends such a cookie after seven days. So the browser's
  storage has it as well, as it has the store (ADR 0048), and a visit without the cookie writes it back. The site has
  answered that visit by the browser's language, so the page is brought again in theirs. It is left alone where the
  address they opened says its language, because that is a link somebody sent.
