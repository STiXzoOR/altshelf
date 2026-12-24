---
'@altshelf/core': minor
'@altshelf/cli': patch
---

More versions have a kind. A link whose query ends in `.ipa`, as a proxy writes it, is `ipa`. A link that names no file,
such as an ADP's folder without its closing slash or a Patreon post, is `pal` when its app has a `marketplaceID`.
`parseFeed` sets `kind` on those versions, and the new `settleKinds` does the same for apps from elsewhere.

The parser keeps two things a feed says and it used to drop: an app's `marketplaceID`, so that E18 is no longer reported
for an app that has one, and a version's `kind`, as E14 advises.

`altshelf build` keeps such a PAL version instead of leaving it out, and publishes a version's `kind` where its link
alone does not say it. `altshelf version add` and `altshelf release` know a bare folder as a duplicate of the same
version.
