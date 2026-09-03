/**
 * Links that hand a source or an app to a sideloading client.
 *
 * Every client takes the feed URL as a percent-encoded `url` query parameter on a `source` host. The universal
 * landing page at altstore.io always offers the PAL scheme on its button, even for Classic-only sources, so
 * AltShelf builds the per-client scheme links itself and keeps the universal link only as the share URL (spec §2).
 */

export const CLIENTS = ['altstore', 'altstore-pal', 'sidestore'] as const

export type Client = (typeof CLIENTS)[number]

const UNIVERSAL_BASE = 'https://altstore.io/source/'

function assertAbsolute(feedUrl: string): URL {
  let parsed: URL
  try {
    parsed = new URL(feedUrl)
  } catch {
    throw new TypeError(`a feed URL must be absolute, got ${feedUrl}`)
  }
  return parsed
}

/**
 * The `<scheme>://source?url=…` link that adds this feed to a client.
 *
 * The same link opens an app: the client selects the bundle id from the source page it lands on.
 */
export function addSourceLink(client: Client, feedUrl: string): string {
  assertAbsolute(feedUrl)
  return `${client}://source?url=${encodeURIComponent(feedUrl)}`
}

export interface UniversalLinkOptions {
  app?: string | undefined
  version?: string | undefined
}

/**
 * The altstore.io landing page for this feed — the link to share, because it works without a client installed.
 *
 * @throws {TypeError} when a version is given without an app: the landing page ignores it, so accepting it would
 * build a link that quietly does less than the caller asked for.
 */
export function universalLink(feedUrl: string, options: UniversalLinkOptions = {}): string {
  const parsed = assertAbsolute(feedUrl)

  if (options.version !== undefined && options.app === undefined) {
    throw new TypeError('a universal link cannot carry a version without an app')
  }

  const link = new URL(`${parsed.host}${parsed.pathname}`, UNIVERSAL_BASE)
  if (options.app !== undefined) {
    link.searchParams.set('app', options.app)
  }
  if (options.version !== undefined) {
    link.searchParams.set('version', options.version)
  }

  return link.href
}
