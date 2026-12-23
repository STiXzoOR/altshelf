/**
 * Regenerates `lib/image-hosts.ts` from the artwork of a catalogue.
 *
 * `next/image` will only optimise a host named in `remotePatterns`, and the alternative — `hostname: '**'` — turns
 * `/_next/image` into an image proxy anyone can point at anything and bill us for. So the allowlist is derived from
 * the pictures the site shows. It used to come from the hosts of the feeds, and a feed is rarely where its pictures
 * are: seven icons in ten went to a phone at full size (amendment 41 of the redesign plan).
 *
 * Next caps `remotePatterns` at fifty entries, and the artwork comes from three times as many hosts. Hosts collapse to
 * the domain they share — every `<user>.github.io` is one `**.github.io` — and the patterns are then ranked by how
 * much artwork each covers and cut at the cap. What falls off the end still renders: `isOptimisableImage` marks it
 * `unoptimized` rather than letting `next/image` throw on a host it was not configured for.
 *
 * Run it with the path of a catalogue, which it only reads (`docs/patterns/registry.md` says when):
 * `ALTSHELF_SNAPSHOT=<path> pnpm --filter @altshelf/web images:sync`.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Db } from '@altshelf/db/database'
import { catalogTable } from '@altshelf/db/schema/catalog'
import { newsTable } from '@altshelf/db/schema/news'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { requirePath } from '@altshelf/db/snapshot/locate'
import { openSnapshot } from '@altshelf/db/snapshot/open'

const outPath = join(import.meta.dirname, '../lib/image-hosts.ts')

/** Next's own limit. Exceeding it is a fatal config error, not a warning. */
export const PATTERN_LIMIT = 50

/** Suffixes that are a registrar's, not a publisher's, so the label in front of them is the site. */
const PUBLIC_SUFFIXES = ['github.io', 'githubusercontent.com']

/**
 * Domains on which anybody can run a server or put one in front of theirs. A wildcard over one of these is
 * `hostname: '**'` by another name, because such a server can answer with any picture, or send the route to one.
 * GitHub's two above only keep files.
 */
const STRANGERS_SERVERS = [
  'amazonaws.com',
  'azurewebsites.net',
  'b-cdn.net',
  'cloudfront.net',
  'cloudfunctions.net',
  'deno.dev',
  'firebaseapp.com',
  'fly.dev',
  'glitch.me',
  'herokuapp.com',
  'netlify.app',
  'on.aws',
  'onrender.com',
  'pages.dev',
  'railway.app',
  'replit.app',
  'run.app',
  'trycloudflare.com',
  'vercel.app',
  'web.app',
  'workers.dev'
]

/** A country's registrar that sells names under a second word, such as `com.br` and `co.uk`. */
const COUNTRY_SUFFIX = /\.(?:ac|co|com|edu|gov|net|org)\.[a-z]{2}$/

/**
 * Hosts that fetch whatever address they are given. One of these on the list is `hostname: '**'` by another name:
 * `external-content.duckduckgo.com/iu/?u=` answers with any picture on the internet.
 */
const OPEN_PROXIES = ['duckduckgo.com']

/**
 * Hosts that answer a browser and refuse a server (seen 2026-12-24: 200 to a phone, 403 to anything else). A page would
 * ask the route in vain and then the host itself, so it asks the host at once. Only a share card goes without.
 */
const BROWSERS_ONLY = ['fastsign.dev']

const LEFT_OUT = new Set([...STRANGERS_SERVERS, ...OPEN_PROXIES, ...BROWSERS_ONLY])

/** An app's page shows this many of its screenshots before anybody scrolls. */
const SCREENSHOTS = 3

export interface Artwork {
  url: string
  /** An icon is one. An app's first three screenshots are one between them. */
  weight: number
}

function domainOf(hostname: string): string {
  const suffix = PUBLIC_SUFFIXES.find((candidate) => hostname.endsWith(`.${candidate}`))
  if (suffix !== undefined) {
    return suffix
  }
  const size = COUNTRY_SUFFIX.test(hostname) ? 3 : 2

  return hostname.split('.').slice(-size).join('.')
}

/** The host of an address the image route would fetch, or none for an address it refuses whatever the list says. */
function hostOf(url: string): string | undefined {
  const parsed = URL.parse(url)

  return parsed?.protocol === 'https:' && parsed.port === '' && parsed.search === '' ? parsed.hostname : undefined
}

const covers = (pattern: string, hostname: string): boolean =>
  pattern.startsWith('**.') ? hostname.endsWith(pattern.slice(2)) : hostname === pattern

/**
 * The patterns, most artwork first, cut at Next's limit.
 *
 * A domain gets `**.domain` when the artwork only ever names subdomains of it, the bare domain when it only ever
 * names the apex, and both when it names both — because `**.example.com` does not match `example.com` itself.
 */
export function patternsFrom(artwork: readonly Artwork[]): string[] {
  const weight = new Map<string, number>()

  for (const picture of artwork) {
    const hostname = hostOf(picture.url)
    const domain = hostname === undefined ? undefined : domainOf(hostname)
    if (domain !== undefined && !LEFT_OUT.has(domain)) {
      const pattern = hostname === domain ? domain : `**.${domain}`
      weight.set(pattern, (weight.get(pattern) ?? 0) + picture.weight)
    }
  }

  // Rounded, because a hundred thirds are not quite the same number in every order.
  const ranked = [...weight].map(([pattern, sum]) => ({ pattern, sum: Math.round(sum * SCREENSHOTS) }))

  return ranked
    .toSorted((a, b) => b.sum - a.sum || a.pattern.localeCompare(b.pattern, 'en'))
    .slice(0, PATTERN_LIMIT)
    .map((entry) => entry.pattern)
}

/** The share of this artwork, by its weight, that a list of patterns lets through the image route. */
export function coverageOf(patterns: readonly string[], artwork: readonly Artwork[]): number {
  let all = 0
  let covered = 0
  for (const picture of artwork) {
    const hostname = hostOf(picture.url)
    all += picture.weight
    covered += hostname !== undefined && patterns.some((pattern) => covers(pattern, hostname)) ? picture.weight : 0
  }

  return all === 0 ? 1 : covered / all
}

const pictures = (urls: readonly (string | null)[], weight = 1): Artwork[] =>
  urls.flatMap((url) => (url === null || url === '' ? [] : [{ url, weight }]))

/** The addresses in a catalogue row's `screenshots`, which is JSON the index run wrote. */
const screenshotsOf = (value: unknown): string[] =>
  (Array.isArray(value) ? value : []).flatMap((entry: unknown) =>
    typeof entry === 'object' && entry !== null && 'url' in entry && typeof entry.url === 'string' ? [entry.url] : []
  )

/** The pictures of every app and of every listed source, by what they are. */
export async function artworkIn(db: Db) {
  const apps = await db.select({ icon: catalogTable.iconUrl, screenshots: catalogTable.screenshots }).from(catalogTable)
  const sources = await db
    .select({
      id: sourcesTable.id,
      blocked: sourcesTable.blocked,
      icon: sourcesTable.iconUrl,
      header: sourcesTable.headerUrl
    })
    .from(sourcesTable)
  const listed = sources.filter((source) => !source.blocked)
  const ids = new Set(listed.map((source) => source.id))
  const news = await db.select({ sourceId: newsTable.sourceId, image: newsTable.imageUrl }).from(newsTable)

  return {
    icons: pictures(apps.map((app) => app.icon)),
    screenshots: pictures(
      apps.flatMap((app) => screenshotsOf(app.screenshots).slice(0, SCREENSHOTS)),
      1 / SCREENSHOTS
    ),
    sources: pictures(listed.flatMap((source) => [source.icon, source.header])),
    news: pictures(news.filter((item) => ids.has(item.sourceId)).map((item) => item.image))
  }
}

export function fileFrom(patterns: readonly string[]): string {
  return `/**
 * The hosts whose artwork \`next/image\` may optimise, generated from the catalogue's own artwork by
 * \`pnpm --filter @altshelf/web images:sync\`. Do not edit.
 *
 * Next caps \`remotePatterns\` at ${PATTERN_LIMIT} entries, so these are the patterns covering the most artwork rather than all of
 * them. Anything not matched here still renders — \`isOptimisableImage\` marks it \`unoptimized\` — because
 * \`next/image\` throws on a host it was not configured for, and a source page that throws because a publisher moved
 * their CDN is worse than one with an unoptimised icon.
 *
 * Several of these keep files for anybody: GitHub, the Internet Archive, Imgur, Discord. \`gh-proxy.com\` hands on what
 * is on GitHub. So anybody can have a picture they put there resized through this domain. That is accepted: GitHub
 * alone allows it, the catalogue cannot do without GitHub, and the others add no way in that it does not give. The
 * route answers with pictures only, at the widths and the quality this site uses, and keeps each for 30 days, so
 * asking again for the same one costs nothing. An address with a query is refused, because \`?n=1\`, \`?n=2\` would buy
 * the same picture again. Asking for many pictures is a matter for the firewall and not for this list.
 *
 * A host that fetches any address it is given is not accepted, nor a domain on which anybody can run a server, because
 * either would make the list meaningless. \`images:sync\` leaves those out by name.
 */
export const IMAGE_PATTERNS: readonly string[] = [
${patterns.map((pattern) => `  '${pattern}'`).join(',\n')}
]

/**
 * Whether \`next/image\` may transform this URL, or must pass it through untouched. The route takes https on its own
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
`
}

if (process.argv[1] === import.meta.filename) {
  const artwork = await artworkIn(openSnapshot(requirePath(), { readOnly: true }))
  const patterns = patternsFrom(Object.values(artwork).flat())
  writeFileSync(outPath, fileFrom(patterns))
  for (const [kind, some] of Object.entries(artwork)) {
    console.log(`${kind}: ${(100 * coverageOf(patterns, some)).toFixed(1)} % of ${some.length}`)
  }
  console.log(`wrote ${patterns.length} patterns`)
}
