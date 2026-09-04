/**
 * The search endpoint, and the only uncached read on the site.
 *
 * §7.2's table: a query string is not a cache tag, so there is no `use cache` here and the edge header is the
 * cache instead. A minute is short enough that a newly indexed app appears quickly and long enough that a burst of
 * identical queries costs one database read.
 */
import { checkRateLimit } from '@vercel/firewall'
import type { z } from 'zod'
import { hub } from '@/data/hub'
import type { SearchQuery } from '@/data/hub-types'
import { apiError, apiJson, apiRateLimited, RATE_LIMIT_ID } from '@/lib/api/respond'
import {
  searchQueryFrom,
  type searchQuerySchema,
  type SearchResponse,
  searchResponseSchema
} from '@/lib/api/search-schema'

/**
 * The parsed query, with the keys the URL did not carry left off rather than set to `undefined`.
 *
 * `exactOptionalPropertyTypes` is on, so an absent filter and a filter explicitly set to nothing are different
 * types — and the seam only accepts the first.
 */
function asSearchQuery(parsed: z.infer<typeof searchQuerySchema>): SearchQuery {
  return {
    q: parsed.q,
    ...(parsed.store === undefined ? {} : { store: parsed.store }),
    ...(parsed.category === undefined ? {} : { category: parsed.category }),
    ...(parsed.source === undefined ? {} : { source: parsed.source }),
    ...(parsed.flags === undefined ? {} : { flags: parsed.flags }),
    ...(parsed.trust === undefined ? {} : { trust: parsed.trust }),
    ...(parsed.sort === undefined ? {} : { sort: parsed.sort }),
    ...(parsed.offset === undefined ? {} : { offset: parsed.offset }),
    ...(parsed.limit === undefined ? {} : { limit: parsed.limit })
  }
}

export async function GET(request: Request): Promise<Response> {
  const limit = await checkRateLimit(RATE_LIMIT_ID, { request })
  if (limit.rateLimited) {
    return apiRateLimited()
  }

  const query = searchQueryFrom(new URL(request.url).searchParams)
  if (!query.success) {
    return apiError('invalid_query', query.error.issues[0]?.message ?? 'The query is not valid.', 400)
  }

  const result = await hub().search(asSearchQuery(query.data))

  const body: SearchResponse = {
    results: result.listings.map((listing) => ({
      bundleId: listing.app.bundleId,
      ...(listing.app.iconUrl === undefined ? {} : { iconUrl: listing.app.iconUrl }),
      ...(listing.app.category === undefined ? {} : { category: listing.app.category }),
      ...(listing.app.sensitive === true ? { sensitive: true } : {}),
      name: listing.app.name,
      kinds: [...listing.kinds]
    })),
    total: result.total,
    nextOffset: result.nextOffset
  }

  // Validated on the way out, not just typed: the schema is what `/about#api` publishes and what the browse
  // island trusts instead of re-parsing, so a field that stopped being returned has to fail here.
  return apiJson(searchResponseSchema.parse(body), 'public, s-maxage=60, stale-while-revalidate=300')
}
