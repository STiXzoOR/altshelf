/** One app as the catalogue knows it, and every source that carries it. */
import { hub } from '@/data/hub'
import { apiError, apiJson, apiRateLimited, withinRateLimit } from '@/lib/api/respond'
import { appSchema } from '@/lib/api/schemas'
import { toApiListing } from '@/lib/api/views'

interface Context {
  params: Promise<{ bundleId: string }>
}

export async function GET(request: Request, context: Context): Promise<Response> {
  if (!(await withinRateLimit(request))) {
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
        canonical: carrier.canonical,
        feedUrl: carrier.feedUrl,
        hasPalApp: carrier.hasPalApp,
        hasOtherApp: carrier.hasOtherApp,
        kinds: carrier.kinds,
        ...(carrier.downloadUrl === undefined ? {} : { downloadUrl: carrier.downloadUrl }),
        ...(carrier.size === undefined ? {} : { size: carrier.size })
      }))
    })
  }

  return apiJson(body)
}
