---
'@altshelf/core': patch
'@altshelf/cli': patch
---

Dependencies move to their current releases: zod 4.6 in core, and plist 6, image-size 2.4 and fflate 0.8.4 in the CLI.
An integer past 2^53 in an `Info.plist` is still read as a `number`, which plist 6 would otherwise hand back as a
`bigint`.
