---
title: next-intl with a hidden default-locale prefix
status: accepted
date: 2026-09-03
decision:
  Localise with next-intl under an `app/[locale]/` segment where the default locale carries no URL prefix and every
  other locale does.
spec: docs/specs/2026-09-02-altshelf-design.md#18-localisation
---

## Context

The catalogue already contains sources and apps published in many languages, and the interface around them was
English-only. Next.js 16.3 exposes route `params` as a promise a layout awaits, which makes a locale segment readable
from every server component without a context provider or a client hook — the thing that previously made App Router
localisation awkward enough to defer.

The alternatives were a subdomain per locale, which needs DNS and certificates per language, and a cookie with no URL
segment, which makes a translated page unshareable.

## Decision

`next-intl` with `localePrefix: 'as-needed'`. English is served at `/apps`, every other locale at `/de/apps`.
Negotiation happens in `proxy.ts` from `Accept-Language` and a `NEXT_LOCALE` cookie, and skips `/api`, `/feeds`,
`/design.md` and `/brand.css` — those are data, and a feed that changed shape by locale would be a different feed.

Only strings this project writes are translated. An app's name, description and release notes are the publisher's words;
where the parser's `localized` bag holds an entry for the request locale the storefront prefers it, and otherwise it
shows what the clients show.

## Consequences

Every existing URL keeps working, because the default locale gains no prefix — nothing to redirect and no link to
update. A translated page is shareable, and the sitemap can carry `hreflang` per locale.

`next-intl`'s formatters wrap the platform's `Intl`, so there is one formatting system rather than two: Day.js stays a
parsing dependency in `@altshelf/core` and its locale files are never loaded. That is [[0027]]'s bundle test applied to
localisation.

Milestone 5 delivers it, alongside the hub pages that first need it. Milestone 4's storefront components take their
strings as props and are locale-agnostic, so nothing there changes when this lands.

ADR 0050 makes it six whole languages, written by the project, and says which pages have an address in each.
