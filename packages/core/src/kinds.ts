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
  versions?: readonly VersionLike[] | undefined
}

/** Any origin will do — only the pathname is inspected, and a relative downloadURL still has one. */
const PLACEHOLDER = 'https://placeholder.invalid/'

function pathnameOf(url: string): string | null {
  try {
    return new URL(url, PLACEHOLDER).pathname
  } catch {
    return null
  }
}

/**
 * The kind of one version, or `null` when the feed does not say enough to tell.
 *
 * `null` is not a failure: plenty of feeds link to a download endpoint with no extension, and the honest answer is
 * that we do not know. Callers decide what to do with that; nothing here guesses.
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

  const pathname = pathnameOf(version.downloadURL)
  if (pathname === null) {
    return null
  }

  if (pathname.toLowerCase().endsWith('.ipa')) {
    return 'ipa'
  }
  if (pathname.endsWith('/manifest.json') || pathname.endsWith('/')) {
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
