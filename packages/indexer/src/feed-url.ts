/**
 * A feed address as the registry would hold it.
 *
 * Two spellings of one address must be one source, or the duplicate check in the submit flow and the crawler both
 * miss: `https://Example.COM:443/s.json?` and `https://example.com/s.json` are the same server answering the same
 * request. The host is case-insensitive and a default port says nothing, so both are normalised away, as is an
 * empty query and any fragment. The path and a query with content stay as typed — most hosts are case-sensitive
 * about paths, and `?feed=pal` selects a feed.
 *
 * Anything that is not an absolute HTTPS URL without credentials is refused with `null` rather than repaired: the
 * fetcher would refuse it anyway (spec §12), and refusing here costs no DNS query.
 */
export function normaliseFeedUrl(candidate: string): string | null {
  let parsed: URL
  try {
    parsed = new URL(candidate.trim())
  } catch {
    return null
  }

  if (parsed.protocol !== 'https:' || parsed.username !== '' || parsed.password !== '') {
    return null
  }

  parsed.hostname = parsed.hostname.toLowerCase()
  parsed.hash = ''
  if (parsed.search === '?' || parsed.search === '') {
    parsed.search = ''
  }
  if (parsed.port === '443') {
    parsed.port = ''
  }

  // `URL` serialises an empty search as nothing, but a bare `?` typed by hand survives `href` on some runtimes.
  // A bare host serialises with a trailing slash; the registry writes `https://alt.getutm.app`, so it goes.
  const href = parsed.href.replace(/\?$/, '')
  return parsed.pathname === '/' ? href.replace(/\/$/, '') : href
}
