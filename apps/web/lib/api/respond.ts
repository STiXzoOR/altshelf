/**
 * The headers every public endpoint answers with.
 *
 * §7.8 fixes both: any origin, because the API is public and a key would be a key everybody shares, and an edge
 * cache the handler names rather than inherits. They live here so a new endpoint cannot ship with one of them.
 */
import type { z } from 'zod'
import { errorSchema } from './schemas.ts'

export const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'content-type'
} as const

/**
 * How many requests one caller may make before the firewall turns them away.
 *
 * Generous, because the API is meant to be used: this is a guard against a runaway script rather than a quota.
 */
export const RATE_LIMIT_ID = 'api'

/**
 * What §7.8 fixes for a cached read: five minutes at the edge, an hour of stale while it refreshes.
 *
 * The search endpoint is the exception and names its own, because it is the one read that is not cached at all.
 */
export const PUBLIC_CACHE = 'public, s-maxage=300, stale-while-revalidate=3600'

/** A successful answer, cached at the edge for as long as the caller says. */
export function apiJson(body: unknown, cacheControl: string): Response {
  return Response.json(body, { headers: { ...CORS_HEADERS, 'cache-control': cacheControl } })
}

/**
 * The answer to a caller who has been turned away, with the one header that tells them what to do about it.
 *
 * A 429 with no `Retry-After` is a 429 a client can only respond to by guessing, and a guessing client retries
 * immediately.
 */
export function apiRateLimited(): Response {
  return new Response(JSON.stringify({ error: 'rate_limited', detail: 'Too many requests. Try again shortly.' }), {
    status: 429,
    headers: { ...CORS_HEADERS, 'content-type': 'application/json', 'cache-control': 'no-store', 'retry-after': '60' }
  })
}

/** A failure, in the one shape `errorSchema` publishes, and never cached. */
export function apiError(error: string, detail: string, status: number): Response {
  const body: z.infer<typeof errorSchema> = { error, detail }

  return Response.json(errorSchema.parse(body), {
    status,
    headers: { ...CORS_HEADERS, 'cache-control': 'no-store' }
  })
}
