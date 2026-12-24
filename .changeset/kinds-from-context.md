---
'@altshelf/core': minor
'@altshelf/cli': patch
---

More versions have a kind. A link whose query ends in `.ipa`, as a proxy writes it, is `ipa`. A link that names no file,
such as an ADP's folder without its closing slash or a Patreon post, is `pal` when its app has a `marketplaceID`, or
when its source has a version known to be `pal` and none known to be `ipa`. `parseFeed` sets `kind` on the versions
these two rules settle, and the new `settleKinds` does the same for apps from elsewhere.

The parser keeps two things a feed says and it used to drop: an app's `marketplaceID`, so that E18 is no longer reported
for an app that has one, and a version's `kind`, as E14 advises.

`altshelf build` keeps such a PAL version instead of leaving it out, `altshelf validate` no longer reports it as E14,
and `altshelf version add` and `altshelf release` know it as a duplicate of the same version.
