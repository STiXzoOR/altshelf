---
'@altshelf/core': minor
---

The parser keeps two things a feed says about itself: the source's `nsfw`, and the app's `patreon` object with its
`pledge`, `currency`, `benefit` and `tiers`. An app's `patreonURL`, which the schema already had, is now read too. None
of the three is reported as an unknown key.
