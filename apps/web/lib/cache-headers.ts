/**
 * How long the edge keeps an answer that only a deployment can change (ADR 0048).
 *
 * The API and the share images read the file the deployment carries. A year is the longest Vercel keeps anything, and a
 * deployment starts with a cache of its own, so the year ends at the next one. The day of `stale-while-revalidate` is for
 * any other cache in between. Vercel takes both directives out of what it sends on, so a browser always asks again.
 */
export const CACHED_UNTIL_DEPLOY = 'public, s-maxage=31536000, stale-while-revalidate=86400'

/** The same response, for the edge to keep until the next deployment. */
export function withCache(response: Response): Response {
  response.headers.set('cache-control', CACHED_UNTIL_DEPLOY)

  return response
}
