# @altshelf/cli

## 0.1.1

### Patch Changes

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - What one feed says stays with that feed. A key in its localised texts
  could change objects outside the feed, so that its words appeared on sources parsed after it. Texts are now collected
  by locale without touching anything shared, and a category, an entitlement or a privacy key is looked up only among
  the ones that are known. The command line keeps every key of a source's own files when it orders them and resolves
  their addresses.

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

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - Dependencies move to their current releases: zod 4.6 in core, and plist 6,
  image-size 2.4 and fflate 0.8.4 in the CLI. An integer past 2^53 in an `Info.plist` is still read as a `number`, which
  plist 6 would otherwise hand back as a `bigint`.

- [#30](https://github.com/STiXzoOR/altshelf/pull/30)
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - Stricter lint rules touched a few lines: what is read from a file or a
  server is given its type at once, and every replacement of all matches says so. Nothing behaves differently.
- Updated dependencies
  [[`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188),
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188),
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188),
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188),
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188),
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188),
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188),
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188),
  [`061aea1`](https://github.com/STiXzoOR/altshelf/commit/061aea1b8803f285e7145cd34dd07888ae73047f),
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188),
  [`dc1c50e`](https://github.com/STiXzoOR/altshelf/commit/dc1c50e8bdf4f969cbbecd28315ef9faa376246b),
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188),
  [`10dbd32`](https://github.com/STiXzoOR/altshelf/commit/10dbd32211d883e36d7af42565e3db2393298188)]:
  - @altshelf/core@0.2.0

## 0.1.0

### Minor Changes

- [#2](https://github.com/STiXzoOR/altshelf/pull/2)
  [`1565c3b`](https://github.com/STiXzoOR/altshelf/commit/1565c3b7d48b415399054a3b5562c37c08e4ed56) Thanks
  [@STiXzoOR](https://github.com/STiXzoOR)! - Milestone 2: the feed format package and the command line.

  `@altshelf/core` gains the tolerant parser, the canonical zod schemas, source identity, version kinds, client deep
  links, the permission dictionaries and the maintainer validator, proven against the feed corpus captured on
  2026-09-02. `@altshelf/cli` gains the maintainer commands, ported to TypeScript behind an injected IO seam.

### Patch Changes

- Updated dependencies
  [[`1565c3b`](https://github.com/STiXzoOR/altshelf/commit/1565c3b7d48b415399054a3b5562c37c08e4ed56)]:
  - @altshelf/core@0.1.0
