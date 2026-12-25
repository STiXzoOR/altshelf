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
import type { StoreFilter } from '@/modules/shell/preferences'
import { appOf, listingsOf, versionsOf } from './db/app.ts'
import { instantOf } from './db/instant.ts'
import { newsOf } from './db/news.ts'
import { sourceOf } from './db/source.ts'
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
  /** The listings the reader's store can install (ADR 0043); every listing under `all`. */
  listings(slug: string, store: StoreFilter): Promise<readonly Listing[]>
  app(slug: string, bundleId: string): Promise<AppDetail | null>
  versions(slug: string, bundleId: string): Promise<readonly VersionView[]>
  news(slug: string): Promise<readonly NewsItem[]>
  /** When the catalogue was last indexed, which says what is pinned; `null` before the first run (ADR 0048). */
  instant(): Promise<Date | null>
}

/**
 * The catalogue this deployment reads.
 *
 * A missing database is not a case it has to answer. `env.ts` refuses to let the process start without one,
 * which is earlier than the first page and earlier than the first cache miss.
 */
export function repository(): CatalogRepository {
  return {
    source: sourceOf,
    listings: listingsOf,
    app: appOf,
    versions: versionsOf,
    news: newsOf,
    instant: instantOf
  }
}
