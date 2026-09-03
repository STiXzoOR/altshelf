/**
 * The seam every page reads the catalogue through.
 *
 * A page that builds its own query couples the interface to the schema and cannot be tested without a database
 * (`docs/patterns/data.md`). It is also what keeps a second implementation possible: single-source mode has no
 * database at all, and the day it is built it satisfies this interface rather than duplicating the pages.
 *
 * `one-repository.test.ts` is what holds the rule — an import of `@altshelf/db` from a page is one line that no
 * review catches twice.
 */
import type { Listing } from '@altshelf/constants/catalog'
import { appOf, listingsOf, versionsOf } from './db/app.ts'
import { newsOf } from './db/news.ts'
import { sourceOf } from './db/source.ts'
import { databaseUrl } from './database.ts'
import type { AppDetail, NewsItem, SourceDetail, VersionView } from './types.ts'

/**
 * Everything a storefront asks about one source.
 *
 * Every method is keyed by slug, including in a deployment that only ever serves one: a storefront that knows
 * which source it is showing is the same page in both, which is the whole point of the seam.
 */
export interface CatalogRepository {
  /** `null` when no such source is visible, which is what makes a page call `notFound()`. */
  source(slug: string): Promise<SourceDetail | null>
  listings(slug: string): Promise<readonly Listing[]>
  app(slug: string, bundleId: string): Promise<AppDetail | null>
  versions(slug: string, bundleId: string): Promise<readonly VersionView[]>
  news(slug: string): Promise<readonly NewsItem[]>
}

/**
 * The catalogue this deployment reads.
 *
 * @throws {ConfigurationError} when the deployment has no database. Checked here rather than at the first query so
 * a misconfigured deploy fails on its first page rather than on its first cache miss.
 */
export function repository(): CatalogRepository {
  databaseUrl()
  return { source: sourceOf, listings: listingsOf, app: appOf, versions: versionsOf, news: newsOf }
}
