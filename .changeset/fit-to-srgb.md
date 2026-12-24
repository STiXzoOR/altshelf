---
'@altshelf/core': minor
---

`fitToSrgb` brings a colour's chroma down to what sRGB holds at its lightness and hue, and leaves those two alone, so a
browser on an sRGB screen does not clip it and turn its hue. `readableTint` now answers through it: a darkened tint
keeps its hue on every screen, where it kept a chroma that only a wide-gamut one could show.
