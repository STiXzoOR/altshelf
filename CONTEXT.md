# Context

The vocabulary AltShelf uses. Every term here means exactly one thing in this repository — in code, in the registry, in
the interface and in conversation. A word used in an identifier, a schema field or a page must appear in this file; if
you need a word that is not here, add it here first.

The contract these terms describe lives in `docs/specs/2026-09-02-altshelf-design.md`. This file names things; the spec
says how they behave.

## Source

A publisher of apps in the AltStore format. A source is identified by a normalised id derived from its URL, so the same
publisher reached through two spellings of one address is one source. In the registry a source is a single JSON file
whose filename is the source's slug, and the slug is the public path segment of its page.

A source is shown by its own icon. One whose feed gives none is shown by its **own app's** icon: the app whose whole
name begins the source's name, as SideStore does "SideStore Official", or else the only app it has, where that app's
first word begins the source's name, as in "Madari Repo" and Madari Media. Under any other name an app would say
something wrong about the source, which then keeps its initial. A mature app never lends its icon, and a source labelled
mature or tweaked keeps its initial: a tweaked app is somebody else's product.

A source is not a server we control and not a host of files: AltShelf stores a URL, a trust label and flags, and reads
what the publisher chose to put there.

## Feed

The JSON document served at a source's URL. Parsing a feed is the only way AltShelf learns what a source offers.

One source can have more than one feed — STiX Apps publishes a Classic feed and a PAL feed — and registry entries
sharing a `group` render as one source with several feeds. Feeds in the wild vary enormously in shape; the parser
tolerates the variants and reports what it had to repair as warnings rather than failing.

## App

One application offered by a source: a bundle identifier, a name, a developer, artwork, a description and one or more
versions. The bundle identifier is what makes two apps the same app across different sources.

## Listing

One app as a single source offers it — the pairing of a source and an app. The same app commonly appears in many sources
with different versions, so a listing is what a source page shows, and the canonical app page is what aggregates every
listing of that app and says where it is available from.

## Version

One downloadable release of an app inside a feed: a version number, a release date, a size, a download URL and a minimum
operating system. A version is the unit a person actually installs, and the unit the storefront's version history lists.

## Kind

Which distribution mechanism something uses. A version is `pal` or `ipa`: PAL when the download URL is an ADP directory
or its manifest, or when the version lists the ADP's files itself; IPA when the URL's path or its query ends in `.ipa`.
A URL that names no file at all is PAL when the app carries a marketplace identifier. A feed may also say the kind of a
version itself, and that wins. Anything else has no kind, and no Get. An app carries the set of kinds its versions have,
and a source is `pal`, `classic` or `mixed`. Kind decides which deep-link scheme a Get button uses and which listings a
store shows.

## Store

The client a reader installs with: AltStore PAL, AltStore Classic, SideStore, Feather or LiveContainer, or all of them
when no choice has been made. Feather signs an app with the reader's own certificate; LiveContainer runs apps inside
itself. A store can install the kinds it understands — PAL the `pal` kind, the other four the `ipa` kind — and the
reader's store decides what every page contains: a listing, a source, a news item or a count is in the store when the
store can install it. The choice is the reader's, kept as a cookie that becomes a hidden part of the page's path (ADR
0043, ADR 0048).

Get works in one of two modes, and the store decides which. In **source mode** — PAL, Classic and SideStore — Get adds
the source that carries the app, so its updates keep arriving. In **install mode** — Feather and LiveContainer — Get
hands over the app itself. A store takes a source only when every app in it is for that store, going by the marketplace
identifier: PAL wants one on each, and Classic, SideStore and Feather want none. LiveContainer takes any.

_Avoid_: client (for the choice itself), installer, store switch, store filter, platform. On a page it is a store and
nothing else.

## Reviewer

Whoever decides about a source before it is listed: its trust, its flags, and whether it is merged. A page says reviewer
for this person, whoever it is that day. _Avoid_ on a page: maintainer, moderator.

## Trust

The reviewer's judgement about who publishes a source, recorded on its registry entry. One of `official` (AltStore and
SideStore themselves), `developer` (published by the app's own developer), `community` (a curated multi-app source) or
`unverified` (not yet reviewed).

Trust is set by a human in a pull request. Submissions and crawler proposals always arrive as `unverified`, and nothing
a feed says about itself can raise its own trust.

## Flag

A content label on a source, set by a reviewer: `nsfw`, `tweaked` (modified or cracked apps) or `jailbreak` (jailbreak
tools). Flags are facts in a page's ribbon, drive the notice line under it, and label every copy the source offers.

A feed's own `nsfw` field is recorded as a hint in the pull request and kept beside the source as the feed's claim. It
is never the flag itself. A **flag suggestion** is a flag the indexer has evidence for and a reviewer has not decided;
it goes in an issue and changes nothing (ADR 0001). Separately, `blocked` removes a source from the site in one deploy
and carries a reason and a date.

## Label

What a reader is told about one copy of an app: `mature`, `tweaked`, `jailbreak`, `beta`, `pal-only` or `patreon`. The
first three come from the source that offers the copy: its flags, and for `mature` the feed's own `nsfw` as well. The
rest come from the listing: a pre-release build, an app that only AltStore PAL can install, and an app a Patreon pledge
unlocks.

A label belongs to a copy, so the same app can carry different ones in two sources. Where the hub shows an app once, it
shows the labels of the copy it recommends, decided on every index run. Only `mature` blurs artwork.

_Avoid_: tag, badge (for the fact itself), warning.

## Category

One of the eight shelves an app can stand on: developer, entertainment, games, lifestyle, other, photo and video, social
and utilities. The word covers two facts, and code says which one it means.

The **declared category** is what a feed says about its own listing, normalised to the eight, and `other` when the feed
says nothing. It stays on the listing as the feed said it.

The **decided category** is the hub's own answer for the app, worked out on every index run. The first that knows wins:
a reviewed override in the registry, the canonical listing's feed, another source that carries the app, the App Store's
genre for the same bundle ID, and keywords in the name and subtitle. Otherwise it is `other`. Pages read this one. Where
it came from is recorded and never shown.

## Emulator

A game that runs other systems' games. Decided on every index run, by a reviewed override or by the listing's own words.
It is a shelf and a list inside Games, not a category.

## Origin

Where a registry entry came from — how AltShelf first heard of the source. One or more of `altstore-classic-trusted`,
`altstore-pal-trusted`, `altstore-pal-collections`, `explore-directory`, `sidestore-default`, `awesome-altstore`,
`github-topic`, `github-code-search`, `submission` and `seed`.

Origin is provenance, not endorsement: it says who pointed at the source, while trust says what a reviewer concluded
about it.

## Vouched for

A source that is a store's own (`official`), or that a store's own list recommends: its origins hold
`altstore-pal-trusted`, `altstore-classic-trusted` or `sidestore-default`. Where AltShelf chooses for a reader, those
sources are asked first, and the rest only when they have nothing to give, or to fill up a list. On a card that takes
turns by the day a store's own source has a turn like the others; it goes first only in an order or a choice between
two: the sources to start with, two sources of one name, a story several carry, and two stories of one date. It is an
order and never a filter, no trust level, and no word on screen. _Avoid_: trusted, verified, recommended.

## Canonical

Used in two senses, both meaning "the one true form".

The **canonical shape** is the normalised structure every feed variant is mapped to by the parser. Nothing downstream of
parsing ever sees a variant — schemas, the database, the interface and the public API all speak the canonical shape.

The **canonical app page** is the hub's single page for an app, aggregated across every source that lists it, with an
available-from section naming those sources. It is the page a search result links to, as opposed to a listing inside one
source.

## Tint

A publisher's colour, as the feed's `tintColor` on a source, an app or a news item, canonicalised to `oklch()` by the
parser and stored as it was published. On screen it flows through one token pair, `--tint` and `--tint-foreground`, set
per page on the element that paints it — a hero, an editorial card, a news card — with a foreground chosen to reach AA.
It is never painted as a literal and never applied to text, and it is not the key colour: the Get pill is AltShelf's
teal on every page whatever the publisher chose.

## Share image

The picture a link to a page shows in a chat or a feed, drawn from the catalogue when it is first asked for. What it
draws is a **share card**, in one of four shapes: an app, a source, a list or a page. It leaves AltShelf, where nobody
can lift a blur, so artwork that is mature, or from a feed not read since an upgrade, is never on one.

## Featured

The apps a page puts first. A source's featured apps are the bundle ids its feed lists as `featuredApps`, in the
publisher's order; the hub's featured shelf is the catalogue's own choice — apps whose canonical listing carries at
least one screenshot and no label that warns, ordered by trust and then by recency, without a beta whose source also
lists the finished app — because no feed speaks for the whole catalogue. It is at most six apps. A category's hero is
the first of its featured apps alone, and a category without one has no hero. Featured is a recommendation of the hub's,
which is why nothing that warns is in it; it changes what is shown first and nothing about trust or flags.

## Pinned

A news item whose feed dates it after the last index run, which is a page's now (ADR 0048). Publishers do this to hold a
notice at the top of their own news, so AltShelf reads it as that: a pinned item leads its source's news with the word
"Pinned" where a date would be, and stays out of the feeds that run across sources. _Avoid_: future-dated, sticky,
announcement.

## Today

The hub's front, chosen by rule from what the feeds publish and never written by AltShelf. Three of its cards change
with the day of the last index run: the **feature**, a news item about an app; the **spotlight**, one source with the
apps it puts first; and the **picks**, a few apps of a second source: the ones it features, or its newest where it
features too few, which are called its apps and not its picks. No app stands on two cards. A card's **candidates** are
everything its rule lets in, those of the sources that are vouched for first, and mature content is never one.

## Source health

Whether the last index run could read a source. A source is **working** when it could and **failing** when it could not;
one that no run has asked yet is neither. **Last read** is the newest fetch that was answered with a feed, whether or
not the feed had changed, and not the newest attempt.

A reader is told a failure as one of six reasons, in a sentence that says what was seen and blames nobody. The error the
indexer stores is never shown.

## Kept page

A page the service worker holds for when there is no network. All of them are of the reader's current store, because one
address is another page for each store (ADR 0048), and choosing another store drops them. A store that comes back after
its cookie has ended keeps them. A kept page is shown only when it is **whole**: every script and style it names is held
too. A search is never one, because its words are in its address. A page that was never opened, and a search, is
answered by the **offline page** instead, which is kept in the reader's language. One that is of an older deployment is
**renewed** once the network answers, and the reader is shown the new one or told of it. _Avoid_: cached page, which is
one the edge holds for everybody.

## Launch screen

What an iPhone or an iPad shows while the installed app starts: the mark on the page's ground, one picture for each
screen, way up and scheme. _Avoid_: splash screen, except in the name of its folder.

## Shared link

What another app hands to the installed one, for `/share` to open. It is read on the device alone. Not a link somebody
shares from AltShelf, which has a **share image**.

## Whole language

A language the site has every word of. Only a whole one is offered: it is in the settings, in the footer and in the
sitemap (ADR 0050). A **publisher's words** are never part of it. They are in whatever language the publisher wrote, and
their pages have one address, the English one, whichever language the buttons around them are in.
