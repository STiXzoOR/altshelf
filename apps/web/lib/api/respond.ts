/**
 * The headers every public endpoint answers with.
 *
 * §7.8 fixes both: any origin, because the API is public and a key would be a key everybody shares, and an edge
 * cache that lasts until the next deployment, for every answer but a refusal. They live here so a new endpoint cannot
 * ship with one of them.
 */
import { checkRateLimit } from '@vercel/firewall'
import type { z } from 'zod'
import { withCache } from '../cache-headers.ts'
import { errorSchema } from './schemas.ts'

export const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'content-type'
} as const

/**
 * The firewall rule every public endpoint is measured against.
 *
 * One rule for the whole API rather than one per endpoint: a script hammering four endpoints in turn is the same
 * script, and four separate budgets would let it through four times over.
 */
const RATE_LIMIT_ID = 'api'

/**
 * Whether this caller is inside the limit.
 *
 * Fails open. `checkRateLimit` throws where it cannot identify the caller — off Vercel, and in local development,
 * because there is no client IP header — and a rate limiter that takes the endpoint down when it cannot do its
 * own job has turned an availability feature into an outage. Being turned away is the exception; answering is the
 * rule.
 */
export async function withinRateLimit(request: Request): Promise<boolean> {
  try {
    return !(await checkRateLimit(RATE_LIMIT_ID, { request })).rateLimited
  } catch {
    return true
  }
}

/** A successful answer, which the edge keeps until the next deployment. */
export function apiJson(body: unknown): Response {
  return withCache(Response.json(body, { headers: CORS_HEADERS }))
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
