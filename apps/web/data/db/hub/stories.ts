/** The publishers' news, across sources, each item with the app it is about. */
import type { Listing } from '@altshelf/constants/catalog'
import { catalog } from '@altshelf/db/repository/catalog'
import { news, type NewsWithSource, type RecentOptions } from '@altshelf/db/repository/news'
import type { FeatureCandidate } from '@altshelf/db/repository/today'
import type { AppRow } from '@altshelf/db/schema/apps'
import type { StoreFilter } from '@/modules/shell/preferences'
import { isCopyEnough, resolvedApp } from '@/modules/storefront/get-links'
import { handle } from '../../database.ts'
import type { HubNewsItem, HubStory } from '../../hub-types.ts'
import { toListing, toNewsItem, toSourceView } from '../../types.ts'
import { instantOf } from '../instant.ts'
import { INSTALLABLE, scopeOf } from '../store-scope.ts'
import { toCarrierView, toCatalogListing, withRowBlur } from './listings.ts'

/** An item with the source that published it and the app it names, or `null` when the row cannot be shown. */
export function toHubNewsItem(row: NewsWithSource): HubNewsItem | null {
  const item = toNewsItem(row)
  // A source no run has reached has no name of its own yet. Its slug is permanent and readable, which is more
  // than a blank byline offers.
  return item === null
    ? null
    : {
        ...item,
        sourceSlug: row.sourceSlug,
        sourceName: row.sourceName ?? row.sourceSlug,
        source: toSourceView(row.source),
        ...(row.app === null ? {} : { listing: toListing(row.app, row.source) })
      }
}

export async function newsOf(
  limit: number,
  store: StoreFilter,
  options?: RecentOptions
): Promise<readonly HubNewsItem[]> {
  const rows = await news.recent(handle(), limit, scopeOf(store), (await instantOf()) ?? undefined, options)

  return rows.map(toHubNewsItem).filter((item) => item !== null)
}

/**
 * The app a story is about as the catalogue has it, where a Get that insists on the copy of the story's own source would
 * lose a reader something; `null` where that copy will do (redesign spec §7.6). It has the kinds of every copy, because
 * Get takes another where the recommended one is not for the store.
 */
async function insteadOfOwn(slug: string, bundleId: string, store: StoreFilter): Promise<Listing | null> {
  const db = handle()
  const row = await catalog.byBundleId(db, bundleId)
  if (row === undefined) {
    return null
  }
  const listing = toCatalogListing(row)
  const carriers = (await catalog.carriers(db, bundleId)).map((carrier) => toCarrierView(carrier, bundleId))

  return isCopyEnough(resolvedApp(listing.app, `/apps/${encodeURIComponent(bundleId)}`, carriers), slug, store)
    ? null
    : { ...listing, kinds: [...new Set(carriers.flatMap((carrier) => carrier.kinds))] }
}

/** The app of a story as Get takes it where the story's own copy is not the one; `null` where it is. */
export async function otherCopyFor(
  story: Pick<FeatureCandidate, 'recommended'>,
  slug: string,
  app: AppRow | null,
  store: StoreFilter
): Promise<Listing | null> {
  if (story.recommended !== null) {
    return toCatalogListing(story.recommended)
  }

  return app === null ? null : insteadOfOwn(slug, app.bundleId, store)
}

/** One item with the app it is about, which has a Get for the reader's store or is not named. */
export async function storyOf(slug: string, id: string, store: StoreFilter): Promise<HubStory | null> {
  const row = await news.bySlug(handle(), slug, id, scopeOf(store) ?? INSTALLABLE)
  const item = row === undefined ? null : toHubNewsItem(row)
  if (row === undefined || item === null) {
    return null
  }

  const other = await otherCopyFor(row, slug, row.app, store)
  const listing = other ?? item.listing
  const original = await news.original(handle(), row)

  return {
    ...item,
    ...(item.listing === undefined || other !== null ? {} : { getFrom: item.sourceSlug }),
    // The catalogue's copy may be mature where this source's says nothing of it, as on the app's own page.
    ...(listing === undefined ? {} : { listing: row.known === null ? listing : withRowBlur(listing, row.known) }),
    original: { slug: original.sourceSlug, id: original.identifier }
  }
}
