---
'@altshelf/core': minor
'@altshelf/cli': patch
---

More versions have a kind. A link whose query ends in `.ipa`, as a proxy writes it, is `ipa`. A link that names no file,
such as an ADP's folder without its closing slash, is `pal` when its source has a version known to be `pal` and none
known to be `ipa`. `parseFeed` sets `kind` on the versions the second rule settles, and the new `settleKinds` does the
same for apps from elsewhere.

`altshelf build` keeps such a PAL version instead of leaving it out, `altshelf validate` no longer reports it as E14,
and `altshelf version add` and `altshelf release` know it as a duplicate of the same version.
