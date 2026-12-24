---
'@altshelf/core': patch
'@altshelf/cli': patch
---

Stricter lint rules touched a few lines: what is read from a file or a server is given its type at once, and every
replacement of all matches says so. Nothing behaves differently.
