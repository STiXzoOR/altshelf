/** One app as the catalogue knows it, and every source that carries it. */
import { checkRateLimit } from '@vercel/firewall'
import { hub } from '@/data/hub'
import { apiError, apiJson, apiRateLimited, PUBLIC_CACHE, RATE_LIMIT_ID } from '@/lib/api/respond'
import { appSchema } from '@/lib/api/schemas'
import { toApiListing } from '@/lib/api/views'

interface Context {
  params: Promise<{ bundleId: string }>
}

export async function GET(request: Request, context: Context): Promise<Response> {
  const limit = await checkRateLimit(RATE_LIMIT_ID, { request })
  if (limit.rateLimited) {
    return apiRateLimited()
  }

  const params = await context.params
  const app = await hub().canonicalApp(decodeURIComponent(params.bundleId))
  if (app === null) {
    return apiError('not_found', 'No source AltShelf indexes carries that bundle identifier.', 404)
  }

  const body = {
    app: appSchema.parse({
      ...toApiListing(app.listing),
      ...(app.description === undefined ? {} : { description: app.description }),
      carriers: app.carriers.map((carrier) => ({
        slug: carrier.source.slug,
        name: carrier.source.name,
        ...(carrier.version === undefined ? {} : { version: carrier.version }),
        canonical: carrier.canonical
      }))
    })
  }

  return apiJson(body, PUBLIC_CACHE)
}
