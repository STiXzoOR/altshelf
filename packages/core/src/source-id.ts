/**
 * Source identity.
 *
 * AltStore's own rule is `sourceID = normalized(sourceURL)`: host, non-default port and path, lowercased, duplicate
 * slashes collapsed, trailing slash and leading `www.` removed, and no scheme, query or fragment (spec §2). Ids
 * produced here match the ids in AltStore's own trusted lists, which is what lets AltShelf line its registry up
 * against them.
 *
 * The rule is re-implemented from that description on purpose. The AltStore client is AGPL and was not consulted.
 */

const DEFAULT_PORTS: Record<string, string> = { 'http:': '80', 'https:': '443' }

/**
 * The stable identity of a source, derived from the URL its feed was fetched from.
 *
 * Never derive an id from anything inside the feed body: a feed that names itself is making a claim, and two feeds
 * have been observed claiming the same identifier.
 *
 * @throws {TypeError} when `url` is not an absolute URL.
 */
export function normalizeSourceId(url: string): string {
  const parsed = new URL(url)

  const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
  const port = parsed.port !== '' && parsed.port !== DEFAULT_PORTS[parsed.protocol] ? `:${parsed.port}` : ''

  const path = parsed.pathname
    .toLowerCase()
    .replaceAll(/\/{2,}/g, '/')
    .replace(/\/$/, '')

  return `${host}${port}${path}`
}

/**
 * A registry slug: the public path segment of a source's page, and therefore permanent.
 *
 * Returns an empty string when the input has nothing sluggable in it, rather than inventing a name — the caller
 * knows what to fall back to and this function does not.
 */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replaceAll(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-+|-+$/g, '')
}
