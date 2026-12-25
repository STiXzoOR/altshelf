/**
 * The fonts a share card is drawn with where the renderer's own lacks a letter: it has Western European ones only.
 *
 * - Geist, which Next carries for its own image renderer, under the SIL Open Font Licence. It adds Vietnamese, Cyrillic
 *   and most other Latin letters, in one weight, which the renderer thickens for a title.
 * - Noto Sans for Greek, which is a language of the site and which Geist does not have, under the same licence, whose text
 *   is beside the files. Regular for the lines and SemiBold for a title. Each is 26 KB, cut from the release of
 *   notofonts/latin-greek-cyrillic to modern Greek and what stands between its words, once for each weight:
 *
 *       uv run --no-project --with fonttools pyftsubset NotoSans-Regular.ttf \
 *         --unicodes='U+0020-007E,U+00A0,U+00AB,U+00B7,U+00BB,U+0370-03FF,U+2013,U+2014,U+2018-201D,U+2026' \
 *         --layout-features='kern,mark,mkmk,ccmp,locl' --no-hinting \
 *         --output-file=apps/web/assets/share-fonts/NotoSansGreek-Regular.ttf
 *
 * Each is a path from the application's root, because nothing imports a font: `next.config.ts` names them so that a
 * deployment has them, and `modules/hub/og-renderer.ts` reads them. No reader is ever sent one.
 */
export const SHARE_FONTS = [
  { name: 'Geist Wide', path: 'node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf' },
  { name: 'Noto Sans Greek', path: 'assets/share-fonts/NotoSansGreek-Regular.ttf' },
  { name: 'Noto Sans Greek', path: 'assets/share-fonts/NotoSansGreek-SemiBold.ttf' }
] as const
