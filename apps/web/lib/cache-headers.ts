/**
 * How long the edge keeps an answer that only a deployment can change (ADR 0048).
 *
 * The API and the share images read the file the deployment carries. A year is the longest Vercel keeps anything, and a
 * deployment starts with a cache of its own, so the year ends at the next one. The day of `stale-while-revalidate` is for
 * any other cache in between. Vercel takes both directives out of what it sends on, so a browser always asks again.
 */
const CACHED_UNTIL_DEPLOY = 'public, s-maxage=31536000, stale-while-revalidate=86400'

/** The same response, for the edge to keep until the next deployment. */
export function withCache(response: Response): Response {
  response.headers.set('cache-control', CACHED_UNTIL_DEPLOY)

  return response
}

/**
 * A minute, for an answer that is right but not whole: a share card whose icon did not come. No `stale-while-revalidate`,
 * because that would hand the poorer one to one more reader.
 */
const CACHED_BRIEFLY = 'public, s-maxage=60'

/** The same response, for the edge to keep for a minute and then ask again. */
export function withBriefCache(response: Response): Response {
  response.headers.set('cache-control', CACHED_BRIEFLY)

  return response
}
