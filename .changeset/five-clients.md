---
'@altshelf/core': minor
---

The client `altstore` is renamed `altstore-classic`, and its links use the `altstore-classic://` scheme that AltStore
Classic answers from 2.2, because AltStore PAL also claims `altstore://`. Feather and LiveContainer join the clients
`addSourceLink` builds for, and the new `installLink` hands one app's archive to a client.
