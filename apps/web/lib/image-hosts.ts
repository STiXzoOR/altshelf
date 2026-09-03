/**
 * The hosts whose artwork `next/image` may optimise, generated from the registry by
 * `pnpm --filter @altshelf/web images:sync`. Do not edit.
 *
 * Next caps `remotePatterns` at 50 entries and the registry serves from far more hosts than that, so these
 * are the patterns covering the most sources rather than all of them. Anything not matched here still renders —
 * `isOptimisableImage` marks it `unoptimized` — because `next/image` throws on a host it was not configured for, and
 * a source page that throws because a publisher moved their CDN is worse than one with an unoptimised icon.
 */
export const IMAGE_PATTERNS: readonly string[] = [
  '**.githubusercontent.com',
  '**.github.io',
  'github.com',
  'bit.ly',
  '**.archive.org',
  '**.altstore.io',
  '**.sidestore.io',
  'hottubapp.io',
  '**.apptesters.org',
  '**.cypwn.xyz',
  '**.furaffinity.app',
  '**.getutm.app',
  '**.starfiles.co',
  'stikdebug.xyz',
  '**.9ani.app',
  '**.anneferret.eu',
  '**.apesofthoth.com',
  '**.appfair.net',
  '**.as207960.net',
  '**.b-cdn.net',
  '**.backblazeb2.com',
  '**.bifab.se',
  '**.boocord.com',
  '**.bruu.eu',
  '**.burrito.software',
  '**.chungchi365.com',
  '**.cizzuk.net',
  '**.cloudfront.net',
  '**.com.br',
  '**.cranci.me',
  '**.cranci.tech',
  '**.crystall1ne.dev',
  '**.epicgames.com',
  '**.ethsign.fyi',
  '**.eyz.ink',
  '**.fedilab.app',
  '**.finanze.me',
  '**.flio.xyz',
  '**.framasoft.org',
  '**.geode-sdk.org',
  '**.getnickel.site',
  '**.hackerwebapp.com',
  '**.heyfordy.dev',
  '**.hottubapp.io',
  '**.hpota.to',
  '**.ignitedemulator.com',
  '**.inmystream.it',
  '**.jvrcruz.games',
  '**.lao.sb',
  '**.libretro.com'
]

/** Whether `next/image` may transform this URL, or must pass it through untouched. */
export function isOptimisableImage(url: string | undefined): boolean {
  if (url === undefined) {
    return false
  }

  try {
    const hostname = new URL(url).hostname

    return IMAGE_PATTERNS.some((pattern) =>
      pattern.startsWith('**.') ? hostname.endsWith(pattern.slice(2)) : hostname === pattern
    )
  } catch {
    return false
  }
}
