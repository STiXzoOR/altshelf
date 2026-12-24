/**
 * The first page of the sources, `DIRECTORY_PAGE_SIZE` of them, in the directory's order.
 *
 * It takes no parameter, so there is no second page here. A caller finds any other source by its name in
 * `/api/v1/search`, or opens it at `/api/v1/sources/{slug}`.
 *
 * Read through the hub's directory seam rather than the table, so a blocked source cannot be listed by an
 * endpoint that forgot the rule (§7.8, `docs/patterns/data.md`).
 */
import { hub } from '@/data/hub'
import { apiJson, apiRateLimited, withinRateLimit } from '@/lib/api/respond'
import { sourceSchema } from '@/lib/api/schemas'
import { toApiSource } from '@/lib/api/views'

export async function GET(request: Request): Promise<Response> {
  if (!(await withinRateLimit(request))) {
    return apiRateLimited()
  }

  const page = await hub().directory({ page: 1 }, 'all')

  return apiJson({ sources: page.sources.map((source) => sourceSchema.parse(toApiSource(source))) })
}
