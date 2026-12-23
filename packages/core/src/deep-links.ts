/**
 * Links that hand a source or an app to a sideloading client.
 *
 * | Client           | Add a source                            | Install an app                           |
 * | ---------------- | --------------------------------------- | ---------------------------------------- |
 * | AltStore Classic | `altstore-classic://source?url=<feed>`  | `altstore-classic://install?url=<ipa>`   |
 * | AltStore PAL     | `altstore-pal://source?url=<feed>`      | `altstore-pal://install?url=<ipa>`       |
 * | SideStore        | `sidestore://source?url=<feed>`         | `sidestore://install?url=<ipa>`          |
 * | Feather          | `feather://source/<raw https feed>`     | `feather://install/<raw https ipa>`      |
 * | LiveContainer    | `livecontainer://source?url=<feed>`     | `livecontainer://install?url=<ipa>`      |
 *
 * A `url` parameter is percent-encoded. Feather reads the unencoded absolute address after the path marker, and
 * takes only https. Classic answers `altstore-classic://` from 2.2; the older `altstore://` is not used, because
 * PAL claims it too and a reader with both would land in the wrong one.
 *
 * The universal landing page at altstore.io always offers the PAL scheme on its button, even for Classic-only
 * sources, so AltShelf builds the per-client scheme links itself and keeps the universal link only as the share URL
 * (spec §2).
 */

export const CLIENTS = ['altstore-classic', 'altstore-pal', 'sidestore', 'feather', 'livecontainer'] as const

export type Client = (typeof CLIENTS)[number]

const UNIVERSAL_BASE = 'https://altstore.io/source/'

function assertAbsolute(url: string): URL {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new TypeError(`a URL must be absolute, got ${url}`)
  }
  return parsed
}

function assertHttps(url: string): void {
  if (assertAbsolute(url).protocol !== 'https:') {
    throw new TypeError(`Feather takes only an https URL, got ${url}`)
  }
}

function clientLink(client: Client, action: 'source' | 'install', url: string): string {
  if (client === 'feather') {
    assertHttps(url)
    return `feather://${action}/${url}`
  }
  assertAbsolute(url)
  return `${client}://${action}?url=${encodeURIComponent(url)}`
}

/**
 * The link that adds this feed to a client.
 *
 * In the AltStore family the same link opens an app: the client selects the bundle id from the source page it lands
 * on.
 *
 * @throws {TypeError} when the URL is not absolute, or is not https for Feather.
 */
export function addSourceLink(client: Client, feedUrl: string): string {
  return clientLink(client, 'source', feedUrl)
}

/**
 * The link that hands one app's archive to a client.
 *
 * @throws {TypeError} when the URL is not absolute, or is not https for Feather.
 */
export function installLink(client: Client, ipaUrl: string): string {
  return clientLink(client, 'install', ipaUrl)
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
