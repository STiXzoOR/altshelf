/**
 * An app's versions, for the dialog that a desktop's Version History opens. The page with the same list is
 * `/apps/<app>/versions`, and it needs none of this.
 */
import { hub } from '@/data/hub'
import { repository } from '@/data/repository'
import type { VersionView } from '@/data/types'
import { apiError, apiJson, apiRateLimited, withinRateLimit } from '@/lib/api/respond'
import type { VersionEntry } from '@/modules/storefront/version-list'

/** What the list shows. A version's address stays here: this is for reading and not for installing. */
const toEntry = (version: VersionView): VersionEntry => ({
  version: version.version,
  ...(version.build === undefined ? {} : { build: version.build }),
  ...(version.date === undefined ? {} : { date: version.date }),
  ...(version.notes === undefined ? {} : { notes: version.notes }),
  ...(version.size === undefined ? {} : { size: version.size })
})

export async function GET(request: Request): Promise<Response> {
  if (!(await withinRateLimit(request))) {
    return apiRateLimited()
  }

  const query = new URL(request.url).searchParams
  const app = query.get('app')
  if (app === null || app === '') {
    return apiError('invalid_query', 'app has to be a bundle identifier.', 400)
  }

  const source = query.get('source')
  const versions = await (source === null ? hub().versions(app) : repository().versions(source, app))

  return versions.length === 0
    ? apiError('not_found', 'No versions are listed for that app.', 404)
    : apiJson({ versions: versions.map(toEntry) })
}
