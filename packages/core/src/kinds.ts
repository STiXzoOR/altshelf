/**
 * Which distribution mechanism a version, an app or a source uses.
 *
 * `pal` is AltStore PAL's: an ADP directory, installed through the EU marketplace API. `ipa` is a signed `.ipa`, which
 * AltStore Classic, SideStore, Feather and LiveContainer install. The distinction decides which clients a Get button
 * offers and which apps a store switch shows, so getting it wrong sends a person to a client that cannot install the app.
 *
 * These take structural shapes rather than the canonical types on purpose: the normaliser needs to ask "what kind
 * is this?" about raw feed data, before there is anything canonical to ask about.
 */

export type Kind = 'pal' | 'ipa'

export interface VersionLike {
  /** Not read here, but declared so a version literal is recognisably a version and not an unrelated object. */
  version?: unknown
  kind?: unknown
  downloadURL?: unknown
  assetURLs?: unknown
}

export interface AppLike {
  /** What Apple calls a notarised app. Only a PAL app has one. */
  marketplaceID?: unknown
  versions?: readonly VersionLike[] | undefined
}

/** Any origin will do — only what follows it is inspected, and a relative downloadURL still has that. */
const PLACEHOLDER = 'https://placeholder.invalid/'

function parseLink(url: string): URL | null {
  try {
    return new URL(url, PLACEHOLDER)
  } catch {
    return null
  }
}

/** Undoes the percent-encoding of ASCII. `decodeURIComponent` throws on a stray `%`, and feeds have those. */
const decodeAscii = (text: string): string =>
  text.replaceAll(/%[0-7][\da-f]/gi, (code) => String.fromCodePoint(Number.parseInt(code.slice(1), 16)))

const IPA = /\.ipa$/i

/** A file extension starts with a letter, so the `.2` of a folder named `2.0.2` is not one. */
const FILE_EXTENSION = /\.(?:[a-z][\da-z]*|7z)$/i

/** A file an app comes in, followed by more: `/Name.ipa/download`. Any other extension may be part of a folder's name. */
const NAMED_FILE = /\.(?:ipa|tipa|zip|deb|dylib)(?=[./]|$)/i

/** Whether the link names a file of any type: at the end of its path or of a value of its query, or an app's anywhere. */
function namesFile(link: URL): boolean {
  const path = decodeAscii(link.pathname)
  const values = link.search.slice(1).split(/[&=]/).map(decodeAscii)

  return (
    [path, ...values].some((part) => FILE_EXTENSION.test(part) || NAMED_FILE.test(part)) ||
    NAMED_FILE.test(decodeAscii(link.hash))
  )
}

/**
 * The kind of one version, or `null` when the feed does not say enough to tell.
 *
 * `null` is not a failure: plenty of feeds link to a download endpoint with no extension, and the honest answer is
 * that we do not know. Callers decide what to do with that; nothing here guesses. What the app says about
 * such a link is `settleKinds`' to read.
 */
export function versionKind(version: VersionLike | null | undefined): Kind | null {
  if (version === null || typeof version !== 'object') {
    return null
  }

  // An explicit kind wins. The predecessor spelled PAL "adp" and feeds written against it still do.
  if (version.kind === 'pal' || version.kind === 'adp') {
    return 'pal'
  }
  if (version.kind === 'ipa') {
    return 'ipa'
  }

  if (version.assetURLs !== null && typeof version.assetURLs === 'object') {
    return 'pal'
  }
  if (typeof version.downloadURL !== 'string') {
    return null
  }

  const link = parseLink(version.downloadURL)
  if (link === null) {
    return null
  }

  if (IPA.test(decodeAscii(link.pathname))) {
    return 'ipa'
  }
  if (link.pathname.endsWith('/manifest.json')) {
    return 'pal'
  }
  // A proxy names the file it passes on in its query: `/apps?=owner/repo/releases/download/1.0/Name.ipa`.
  if (IPA.test(decodeAscii(link.search))) {
    return 'ipa'
  }
  if (link.pathname.endsWith('/')) {
    return 'pal'
  }

  return null
}

/** Every kind the app's versions offer. Versions whose kind cannot be told contribute nothing. */
export function appKinds(app: AppLike | null | undefined): Set<Kind> {
  const kinds = new Set<Kind>()
  for (const version of app?.versions ?? []) {
    const kind = versionKind(version)
    if (kind !== null) {
      kinds.add(kind)
    }
  }
  return kinds
}

/** An address of the web, or a relative one, that names no file: an ADP's folder without its closing slash, or a post. */
function isBareLink(version: VersionLike): boolean {
  const link = typeof version.downloadURL === 'string' ? parseLink(version.downloadURL) : null
  return link !== null && (link.protocol === 'https:' || link.protocol === 'http:') && !namesFile(link)
}

/** An empty identifier says nothing: feeds write one for an app that is an ipa. */
const isMarketplaceApp = (app: AppLike): boolean =>
  typeof app.marketplaceID === 'number' || (typeof app.marketplaceID === 'string' && app.marketplaceID.trim() !== '')

const settleVersion = (version: VersionLike): VersionLike =>
  versionKind(version) === null && isBareLink(version) ? { ...version, kind: 'pal' } : version

/**
 * The same apps, with `kind` set to `pal` on each version whose link names no file and whose app has a `marketplaceID`.
 *
 * AltStore PAL takes the address of an ADP's `manifest.json`, of the folder around it, or of the Patreon post it is
 * attached to. Its own feed uses all three, and the last two say nothing alone. What a link does say wins over the app:
 * an `.ipa` stays `ipa`, and a link that names some other file stays unknown.
 *
 * The rest of the source says nothing about such a link. PAL refuses a source with an app that has no identifier, so a
 * Get for that app would only fail.
 *
 * `parseFeed` has done this to what it returns, so only a caller with apps from elsewhere needs it.
 */
export function settleKinds<A extends AppLike>(apps: readonly A[]): A[] {
  return apps.map((app) =>
    app.versions !== undefined && isMarketplaceApp(app) ? { ...app, versions: app.versions.map(settleVersion) } : app
  )
}

/**
 * How the source as a whole should be offered.
 *
 * A source nothing can be told about is `classic`, because that is what the clients assume. Offering the Classic
 * scheme to a source that turns out to be PAL fails visibly in the client, which is better than silently offering
 * a PAL link for a feed full of `.ipa` files.
 */
export function sourceKind(apps: readonly AppLike[]): 'pal' | 'classic' | 'mixed' {
  const kinds = new Set<Kind>()
  for (const app of apps) {
    for (const kind of appKinds(app)) {
      kinds.add(kind)
    }
  }

  if (kinds.size > 1) {
    return 'mixed'
  }
  if (kinds.has('pal')) {
    return 'pal'
  }
  return 'classic'
}
