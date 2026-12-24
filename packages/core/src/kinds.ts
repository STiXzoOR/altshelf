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

/** Whether the link names a file of any type, in its path or at the end of its query. */
const namesFile = (link: URL): boolean =>
  FILE_EXTENSION.test(decodeAscii(link.pathname)) || FILE_EXTENSION.test(decodeAscii(link.search))

/**
 * The kind of one version, or `null` when the feed does not say enough to tell.
 *
 * `null` is not a failure: plenty of feeds link to a download endpoint with no extension, and the honest answer is
 * that we do not know. Callers decide what to do with that; nothing here guesses. What the app and the rest of
 * the source say about such a link is `settleKinds`' to read.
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

  if (IPA.test(link.pathname)) {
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

/** A link that names no file, which in a PAL source is the ADP's own folder without its closing slash. */
function isBareLink(version: VersionLike): boolean {
  const link = typeof version.downloadURL === 'string' ? parseLink(version.downloadURL) : null
  return link !== null && !namesFile(link)
}

/** An empty identifier says nothing: feeds write one for an app that is an ipa. */
const isMarketplaceApp = (app: AppLike): boolean =>
  typeof app.marketplaceID === 'number' || (typeof app.marketplaceID === 'string' && app.marketplaceID.trim() !== '')

const settleVersion = (version: VersionLike): VersionLike =>
  versionKind(version) === null && isBareLink(version) ? { ...version, kind: 'pal' } : version

const settleApp = <A extends AppLike>(app: A): A =>
  app.versions === undefined ? app : { ...app, versions: app.versions.map(settleVersion) }

/**
 * The same apps, with `kind` set on each version whose link names no file and that its app or its source explains.
 *
 * AltStore PAL takes the address of an ADP's `manifest.json`, of the folder around it, or of the Patreon post it is
 * attached to. Its own feed uses all three, and the last two say nothing alone. Such a version is `pal`:
 *
 * - in an app with a `marketplaceID`, whatever else the source has;
 * - in a source with a version known to be `pal` and none known to be `ipa`.
 *
 * What a link says wins over both: an `.ipa` stays `ipa`, and a link that names some other file stays unknown.
 *
 * `parseFeed` has done this to what it returns, so only a caller with apps from elsewhere needs it.
 */
export function settleKinds<A extends AppLike>(apps: readonly A[]): A[] {
  const explained = apps.map((app) => (isMarketplaceApp(app) ? settleApp(app) : app))

  return sourceKind(explained) === 'pal' ? explained.map(settleApp) : explained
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
