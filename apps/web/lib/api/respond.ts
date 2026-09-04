/**
 * The headers every public endpoint answers with.
 *
 * §7.8 fixes both: any origin, because the API is public and a key would be a key everybody shares, and an edge
 * cache the handler names rather than inherits. They live here so a new endpoint cannot ship with one of them.
 */
import type { z } from 'zod'
import { errorSchema } from './schemas.ts'

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'content-type'
} as const

/**
 * What §7.8 fixes for a cached read: five minutes at the edge, an hour of stale while it refreshes.
 *
 * The search endpoint is the exception and names its own, because it is the one read that is not cached at all.
 */
export const PUBLIC_CACHE = 'public, s-maxage=300, stale-while-revalidate=3600'

/** A successful answer, cached at the edge for as long as the caller says. */
export function apiJson(body: unknown, cacheControl: string): Response {
  return Response.json(body, { headers: { ...CORS, 'cache-control': cacheControl } })
}

/** A failure, in the one shape `errorSchema` publishes, and never cached. */
export function apiError(error: string, detail: string, status: number): Response {
  const body: z.infer<typeof errorSchema> = { error, detail }

  return Response.json(errorSchema.parse(body), {
    status,
    headers: { ...CORS, 'cache-control': 'no-store' }
  })
}
