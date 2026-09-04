---
'@altshelf/core': patch
---

`contrast` now measures the colour a screen shows: an oklch colour outside sRGB is gamut-mapped the way a browser maps
it before the ratio is taken, and the lower of Chrome's clipping and Safari's chroma reduction is the answer.
`readableTint` and every tint pair built on it now darken a saturated red until white really reads on it.
