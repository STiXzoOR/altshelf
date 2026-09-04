/** One source, with the feed address and the apps it carries. */
import { checkRateLimit } from '@vercel/firewall'
import { repository } from '@/data/repository'
import { apiError, apiJson, apiRateLimited, PUBLIC_CACHE, RATE_LIMIT_ID } from '@/lib/api/respond'
import { sourceDetailSchema } from '@/lib/api/schemas'
import { toApiListing, toApiSource } from '@/lib/api/views'

interface Context {
  params: Promise<{ slug: string }>
}

export async function GET(request: Request, context: Context): Promise<Response> {
  const limit = await checkRateLimit(RATE_LIMIT_ID, { request })
  if (limit.rateLimited) {
    return apiRateLimited()
  }

  const params = await context.params
  const catalogue = repository()
  const source = await catalogue.source(params.slug)
  if (source === null) {
    return apiError('not_found', 'No source is published under that slug.', 404)
  }

  const listings = await catalogue.listings(source.slug)
  const body = {
    source: sourceDetailSchema.parse({
      ...toApiSource(source),
      ...(source.subtitle === undefined ? {} : { subtitle: source.subtitle }),
      ...(source.description === undefined ? {} : { description: source.description }),
      feedUrl: source.feedUrl,
      apps: listings.map(toApiListing)
    })
  }

  return apiJson(body, PUBLIC_CACHE)
}
