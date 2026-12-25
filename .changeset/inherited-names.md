---
'@altshelf/core': patch
'@altshelf/cli': patch
---

What one feed says stays with that feed. A key in its localised texts could change objects outside the feed, so that its
words appeared on sources parsed after it. Texts are now collected by locale without touching anything shared, and a
category, an entitlement or a privacy key is looked up only among the ones that are known. The command line keeps every
key of a source's own files when it orders them and resolves their addresses.
