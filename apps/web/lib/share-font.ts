/**
 * The second font of the share cards: Geist, which Next carries for its own image renderer, under the SIL Open Font
 * Licence. The renderer's own copy has Western European letters only. This one adds Vietnamese, Cyrillic and most other
 * Latin letters, in one weight, which the renderer thickens for a title.
 *
 * It is a path from the application's root, because nothing imports a font: `next.config.ts` names it so that a
 * deployment has it, and `modules/hub/og-renderer.ts` reads it.
 */
export const SHARE_FONT = 'node_modules/next/dist/compiled/@vercel/og/Geist-Regular.ttf'
