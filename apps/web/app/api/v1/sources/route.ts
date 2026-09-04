/**
 * Every source AltShelf indexes.
 *
 * Read through the hub's directory seam rather than the table, so a blocked source cannot be listed by an
 * endpoint that forgot the rule (§7.8, `docs/patterns/data.md`).
 */
import { checkRateLimit } from '@vercel/firewall'
import { hub } from '@/data/hub'
import { apiJson, apiRateLimited, PUBLIC_CACHE, RATE_LIMIT_ID } from '@/lib/api/respond'
import { sourceSchema } from '@/lib/api/schemas'
import { toApiSource } from '@/lib/api/views'

export async function GET(request: Request): Promise<Response> {
  const limit = await checkRateLimit(RATE_LIMIT_ID, { request })
  if (limit.rateLimited) {
    return apiRateLimited()
  }

  const page = await hub().directory({ page: 1 })

  return apiJson({ sources: page.sources.map((source) => sourceSchema.parse(toApiSource(source))) }, PUBLIC_CACHE)
}
