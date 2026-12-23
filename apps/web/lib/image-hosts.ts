/**
 * The hosts whose artwork `next/image` may optimise, generated from the catalogue's own artwork by
 * `pnpm --filter @altshelf/web images:sync`. Do not edit.
 *
 * Next caps `remotePatterns` at 50 entries, so these are the patterns covering the most artwork rather than all of
 * them. Anything not matched here still renders — `isOptimisableImage` marks it `unoptimized` — because
 * `next/image` throws on a host it was not configured for, and a source page that throws because a publisher moved
 * their CDN is worse than one with an unoptimised icon.
 *
 * Several of these keep files for anybody: GitHub, the Internet Archive, Imgur, Discord. `gh-proxy.com` hands on what
 * is on GitHub. So anybody can have a picture they put there resized through this domain. That is accepted: GitHub
 * alone allows it, the catalogue cannot do without GitHub, and the others add no way in that it does not give. The
 * route answers with pictures only, at the widths and the quality this site uses, and keeps each for 30 days, so
 * asking again for the same one costs nothing. An address with a query is refused, because `?n=1`, `?n=2` would buy
 * the same picture again. Asking for many pictures is a matter for the firewall and not for this list.
 *
 * A host that fetches any address it is given is not accepted, nor a domain on which anybody can run a server, because
 * either would make the list meaningless. `images:sync` leaves those out by name.
 */
export const IMAGE_PATTERNS: readonly string[] = [
  'delvek.net',
  '**.githubusercontent.com',
  '**.cypwn.xyz',
  '**.mzstatic.com',
  '**.nabzclan.vip',
  'gh-proxy.com',
  '**.thuthuatjb.com',
  '**.archive.org',
  '**.imgur.com',
  '**.github.io',
  'github.com',
  '**.altstore.io',
  '**.sidestore.io',
  '**.cizzuk.net',
  '**.stux.me',
  '**.omnidev.org',
  '**.squarespace-cdn.com',
  'march.games',
  '**.epicgames.com',
  '**.framasoft.org',
  '**.hottubapp.io',
  'operationidroid.com',
  '**.jsdelivr.net',
  '**.oatmealdome.me',
  '**.sachcharak.com',
  'apptesters.org',
  '**.boocord.com',
  '**.bruu.eu',
  '**.jvrcruz.games',
  '**.salupovteam.com',
  '**.anneferret.eu',
  '**.as207960.net',
  'theodyssey.dev',
  '**.appfair.net',
  '**.inmystream.it',
  '**.twimg.com',
  '**.catbox.moe',
  '**.ipa4fun.com',
  '**.manicemu.site',
  '**.pinimg.com',
  '**.thatfinn.dev',
  'taurine.app',
  '**.woc.earth',
  '**.finanze.me',
  '**.getutm.app',
  '**.hpota.to',
  '**.moga.moe',
  '**.radiojhero.com',
  '**.rateme.lv',
  'camelus.app'
]

/**
 * Whether `next/image` may transform this URL, or must pass it through untouched. The route takes https on its own
 * port, without a query, and refuses any other address with an error where the picture should be.
 */
export function isOptimisableImage(url: string | undefined): boolean {
  if (url === undefined) {
    return false
  }

  try {
    const parsed = new URL(url)

    return (
      parsed.protocol === 'https:' &&
      parsed.port === '' &&
      parsed.search === '' &&
      IMAGE_PATTERNS.some((pattern) =>
        pattern.startsWith('**.') ? parsed.hostname.endsWith(pattern.slice(2)) : parsed.hostname === pattern
      )
    )
  } catch {
    return false
  }
}
