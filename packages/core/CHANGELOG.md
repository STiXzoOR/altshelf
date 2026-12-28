# @altshelf/core

## 0.2.0

### Minor Changes

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - A bundle identifier is read without the spaces around it, wherever a feed
  writes one: on an app, in `featuredApps` and in a news item's `appID`. Two entries that differed by a space alone were
  two apps, and are now one, of which the first is kept. The new warning `bundle-id-spaces` says which feeds need it.

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - The parser keeps two things a feed says about itself: the source's `nsfw`,
  and the app's `patreon` object with its `pledge`, `currency`, `benefit` and `tiers`. An app's `patreonURL`, which the
  schema already had, is now read too. None of the three is reported as an unknown key.

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - `fitToSrgb` brings a colour's chroma down to what sRGB holds at its
  lightness and hue, and leaves those two alone, so a browser on an sRGB screen does not clip it and turn its hue.
  `readableTint` now answers through it: a darkened tint keeps its hue on every screen, where it kept a chroma that only
  a wide-gamut one could show.

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - The client `altstore` is renamed `altstore-classic`, and its links use the
  `altstore-classic://` scheme that AltStore Classic answers from 2.2, because AltStore PAL also claims `altstore://`.
  Feather and LiveContainer join the clients `addSourceLink` builds for, and the new `installLink` hands one app's
  archive to a client.

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - More versions have a kind. A link whose query ends in `.ipa`, as a proxy
  writes it, is `ipa`. A link that names no file, such as an ADP's folder without its closing slash or a Patreon post,
  is `pal` when its app has a `marketplaceID`. `parseFeed` sets `kind` on those versions, and the new `settleKinds` does
  the same for apps from elsewhere.

  The parser keeps two things a feed says and it used to drop: an app's `marketplaceID`, so that E18 is no longer
  reported for an app that has one, and a version's `kind`, as E14 advises.

  `altshelf build` keeps such a PAL version instead of leaving it out, and publishes a version's `kind` where its link
  alone does not say it. `altshelf version add` and `altshelf release` know a bare folder as a duplicate of the same
  version.

- [#38](https://github.com/STiXzoOR/altshelf/pull/38)
  [`061aea1`](https://github.com/STiXzoOR/altshelf/commit/061aea1b8803f285e7145cd34dd07888ae73047f) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - `normalizeFeedDate` and the `formatCss` passed on from culori are gone.
  Nothing used either: `parseFeedDate` and `toIsoInstant` do the first, and culori has the second.

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - A link into a client is built from the address as a browser reads it, so
  an upper-case scheme, a space or a host with other letters no longer makes one that the client refuses. A host without
  a path is kept without one.

  Feather is no longer handed an address that holds `/source/https://` or `/install/https://`: it would read a second
  link there, and add that source without asking. `addSourceLink` and `installLink` throw, and `acceptsUrl(client, url)`
  says beforehand.

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - `toSrgbParts` reads the red, green and blue of a colour as an sRGB screen
  clips them, from 0 to 1.

### Patch Changes

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - A size that no number holds exactly is read as no size. It was kept, and a
  database that stores it as an integer could not read the row again.

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - What one feed says stays with that feed. A key in its localised texts
  could change objects outside the feed, so that its words appeared on sources parsed after it. Texts are now collected
  by locale without touching anything shared, and a category, an entitlement or a privacy key is looked up only among
  the ones that are known. The command line keeps every key of a source's own files when it orders them and resolves
  their addresses.

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - Dependencies move to their current releases: zod 4.6 in core, and plist 6,
  image-size 2.4 and fflate 0.8.4 in the CLI. An integer past 2^53 in an `Info.plist` is still read as a `number`, which
  plist 6 would otherwise hand back as a `bigint`.

- [#14](https://github.com/STiXzoOR/altshelf/pull/14)
  [`dc1c50e`](https://github.com/STiXzoOR/altshelf/commit/dc1c50e8bdf4f969cbbecd28315ef9faa376246b) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - `contrast` now measures the colour a screen shows: an oklch colour outside
  sRGB is gamut-mapped the way a browser maps it before the ratio is taken, and the lower of Chrome's clipping and
  Safari's chroma reduction is the answer. `readableTint` and every tint pair built on it now darken a saturated red
  until white really reads on it.

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - Stricter lint rules touched a few lines: what is read from a file or a
  server is given its type at once, and every replacement of all matches says so. Nothing behaves differently.

## 0.1.0

### Minor Changes

- [#2](https://github.com/STiXzoOR/altshelf/pull/2)
  [`1565c3b`](https://github.com/STiXzoOR/altshelf/commit/1565c3b7d48b415399054a3b5562c37c08e4ed56) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - Milestone 2: the feed format package and the command line.

  `@altshelf/core` gains the tolerant parser, the canonical zod schemas, source identity, version kinds, client deep
  links, the permission dictionaries and the maintainer validator, proven against the feed corpus captured on
  2026-09-02. `@altshelf/cli` gains the maintainer commands, ported to TypeScript behind an injected IO seam.
