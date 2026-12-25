# Third-party notices

AltShelf is MIT licensed. This file records work by other people that is reused in this repository as source rather than
as a dependency, and the terms it is reused under. Dependencies resolved by pnpm are not listed here — their licences
travel with them in the lockfile and in `node_modules`.

The rule: if code or data is copied into this repository from somewhere else, it gets an entry here in the same commit
that copies it. An uncredited copy is a licence violation regardless of intent.

## therealFoxster/altsource-viewer — permission dictionaries

- **Reused in:** `packages/core/src/data/entitlements.ts`, `packages/core/src/data/privacy.ts`
- **Upstream:** [therealFoxster/altsource-viewer](https://github.com/therealFoxster/altsource-viewer)
- **Licence:** MIT

The mappings from iOS entitlement keys and privacy usage-description keys to human-readable descriptions. They reach
AltShelf by way of the predecessor project's own milestone 6, which adapted them; the wording has since been edited and
extended, and the collapse rule for unrecognised keys is AltShelf's own.

The underlying key names are Apple's, taken from public developer documentation. Key names are facts about the platform,
not creative work, but the curation and the plain-English descriptions are the reused part.

```text
MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## Noto Sans — the Greek letters of the share images

- **Reused in:** `apps/web/assets/share-fonts/NotoSansGreek-Regular.ttf` and `NotoSansGreek-SemiBold.ttf`
- **Upstream:** [notofonts/latin-greek-cyrillic](https://github.com/notofonts/latin-greek-cyrillic)
- **Licence:** SIL Open Font Licence 1.1, whole in `apps/web/assets/share-fonts/OFL.txt`

Copyright 2022 The Noto Project Authors. Both files are cut down to modern Greek, the digits and the punctuation; the
command is in `apps/web/lib/share-font.ts`. The server draws pictures with them, and no page loads them.

## The stores' icons

- **Reused in:** `apps/web/public/icons/stores/` — `altstore.webp`, `sidestore.webp`, `feather.webp`,
  `livecontainer.webp`
- **Whose they are:** AltStore's, SideStore's, Feather's and LiveContainer's own app icons
- **Licence:** none is claimed. Each is its project's mark and not covered by this repository's MIT licence

They are shown only to name the app that will open when a reader installs something. AltShelf is not affiliated with any
of the four. A project that would rather its icon were not used can ask, through the address in `SECURITY.md`, and a
plain glyph takes its place.

## M PLUS Rounded 1c — the wordmark's letters

- **Reused in:** `packages/ui/src/brand/fonts/m-plus-rounded-1c-800.subset.ttf`, and the outline drawn from it in
  `packages/ui/src/brand/wordmark-path.ts`
- **Upstream:** [google/fonts, `ofl/mplusrounded1c`](https://github.com/google/fonts/tree/main/ofl/mplusrounded1c)
- **Licence:** SIL Open Font License 1.1, Copyright 2016 The Rounded M+ Project Authors. The full text is beside the
  font, in `packages/ui/src/brand/fonts/OFL.txt`.

The ExtraBold, cut to basic Latin. A script reads it to draw the word "AltShelf"; it is never served.

## What is deliberately not reused

**The AltStore client.** AltStore is AGPL. No code from it is in this repository and none was consulted while writing
it. Where AltShelf implements behaviour the client also implements — the source identity rule in
`packages/core/src/source-id.ts`, and the deep-link schemes — it is written from the published description in the
project's own design spec and from the clients' documented URL schemes, not from reading the client.

This matters more than the usual care about attribution: reusing AGPL code here would make AltShelf AGPL, and the
project is MIT so that anyone can deploy the storefront for their own source.

## Captured feed data

`packages/core/test/fixtures/feeds/` holds feed documents published by third parties and captured on 2026-09-02. They
are other people's content, kept verbatim as test fixtures so the parser is proven against what the ecosystem actually
serves rather than against invented examples. They are not redistributed as part of the published packages — `files`
limits the npm tarball to `dist`.

A source maintainer who would rather their feed were not kept here can ask, through the address in `SECURITY.md`, and it
will be removed.
