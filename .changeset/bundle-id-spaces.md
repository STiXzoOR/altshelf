---
'@altshelf/core': minor
---

A bundle identifier is read without the spaces around it, wherever a feed writes one: on an app, in `featuredApps` and
in a news item's `appID`. Two entries that differed by a space alone were two apps, and are now one, of which the first
is kept. The new warning `bundle-id-spaces` says which feeds need it.
