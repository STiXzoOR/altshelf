---
'@altshelf/core': minor
---

A link into a client is built from the address as a browser reads it, so an upper-case scheme, a space or a host with
other letters no longer makes one that the client refuses. A host without a path is kept without one.

Feather is no longer handed an address that holds `/source/https://` or `/install/https://`: it would read a second link
there, and add that source without asking. `addSourceLink` and `installLink` throw, and `acceptsUrl(client, url)` says
beforehand.
