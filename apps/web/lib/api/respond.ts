/**
 * The headers every public endpoint answers with.
 *
 * §7.8 fixes both: any origin, because the API is public and a key would be a key everybody shares, and an edge
 * cache that lasts until the next deployment, for every answer but a refusal. They live here so a new endpoint cannot
 * ship with one of them.
 *
 * No handler counts requests. Vercel's firewall does, for every address under `/api`, before one reaches us. A caller who
 * asks too often sees its answer and not ours: status 429, plain text, none of these headers, and a minute to wait.
 */
import type { z } from 'zod'
import { withCache } from '../cache-headers.ts'
import { errorSchema } from './schemas.ts'

export const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, OPTIONS',
  'access-control-allow-headers': 'content-type'
} as const

/** A successful answer, which the edge keeps until the next deployment. */
export function apiJson(body: unknown): Response {
  return withCache(Response.json(body, { headers: CORS_HEADERS }))
}

/** A failure, in the one shape `errorSchema` publishes, and never cached. */
export function apiError(error: string, detail: string, status: number): Response {
  const body: z.infer<typeof errorSchema> = { error, detail }

  return Response.json(errorSchema.parse(body), {
    status,
    headers: { ...CORS_HEADERS, 'cache-control': 'no-store' }
  })
}
