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

Which distribution mechanism something uses. A version is `pal` or `ipa`: PAL when the version's app carries a
marketplace identifier and the download URL is an ADP directory, a manifest or an opaque path; IPA when the URL ends in
`.ipa`. An app carries the set of kinds its versions have, and a source is `pal`, `classic` or `mixed`. Kind decides
which deep-link scheme a Get button uses and which feed the store switch shows.

## Trust

The reviewer's judgement about who publishes a source, recorded on its registry entry. One of `official` (AltStore and
SideStore themselves), `developer` (published by the app's own developer), `community` (a curated multi-app source) or
`unverified` (not yet reviewed).

Trust is set by a human in a pull request. Submissions and crawler proposals always arrive as `unverified`, and nothing
a feed says about itself can raise its own trust.

## Flag

A content label on a source, set by a reviewer: `nsfw`, `tweaked` (modified or cracked apps) or `jailbreak` (jailbreak
tools). Flags drive the notice dialog shown before entering a source and the blurring of sensitive artwork.

A feed's own `nsfw` field is recorded as a hint in the pull request and never trusted as the flag itself. Separately,
`blocked` removes a source from the site in one deploy and carries a reason and a date.

## Origin

Where a registry entry came from — how AltShelf first heard of the source. One or more of `altstore-classic-trusted`,
`altstore-pal-trusted`, `altstore-pal-collections`, `explore-directory`, `sidestore-default`, `awesome-altstore`,
`github-topic`, `github-code-search`, `submission` and `seed`.

Origin is provenance, not endorsement: it says who pointed at the source, while trust says what a reviewer concluded
about it.

## Canonical

Used in two senses, both meaning "the one true form".

The **canonical shape** is the normalised structure every feed variant is mapped to by the parser. Nothing downstream of
parsing ever sees a variant — schemas, the database, the interface and the public API all speak the canonical shape.

The **canonical app page** is the hub's single page for an app, aggregated across every source that lists it, with an
available-from section naming those sources. It is the page a search result links to, as opposed to a listing inside one
source.
