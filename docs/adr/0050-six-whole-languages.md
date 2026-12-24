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
  language. The canonical link, the preview's address, the structured data and the sitemap all ask it. The sitemap names
  every language of a page, and `x-default` for the address that sends a reader on to theirs.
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
- The service worker keeps the offline page of every language when it is installed, which is now six.
- `next-intl` writes the reader's choice with a script, and Safari ends such a cookie after seven days. Each visit
  writes it again. A reader who chose another language than their browser's and stays away for longer than a week
  chooses again: a link somebody sent is no choice, so the page they come back to cannot tell what they had chosen.
