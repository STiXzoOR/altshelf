/**
 * The view types, as the API answers with them.
 *
 * A separate shape from the one the pages read: a page's view carries things a client has no use for — a blur
 * placeholder, an icon-health flag — and adding a field to a page's type should not change what the API publishes.
 */
import type { Listing, Screenshot, SourceView } from '@altshelf/constants/catalog'
import type { SearchResult } from '@/data/hub-types'
import type { SearchResponse } from '@/lib/api/search-schema'
import { cardScreenshots } from '@/lib/card-screenshots'

export function toApiSource(source: SourceView) {
  return {
    slug: source.slug,
    name: source.name,
    ...(source.iconUrl === undefined ? {} : { iconUrl: source.iconUrl }),
    ...(source.website === undefined ? {} : { website: source.website }),
    trust: source.trust,
    flags: [...source.flags],
    ...(source.sensitive === true ? { sensitive: true } : {}),
    health: source.health,
    appCount: source.appCount
  }
}

export function toApiListing(listing: Listing) {
  return {
    bundleId: listing.app.bundleId,
    name: listing.app.name,
    ...(listing.app.subtitle === undefined ? {} : { subtitle: listing.app.subtitle }),
    ...(listing.app.developer === undefined ? {} : { developer: listing.app.developer }),
    beta: listing.app.beta === true,
    ...(listing.app.tint === undefined ? {} : { tint: listing.app.tint }),
    ...(listing.app.iconUrl === undefined ? {} : { iconUrl: listing.app.iconUrl }),
    ...(listing.app.category === undefined ? {} : { category: listing.app.category }),
    labels: [...listing.app.labels],
    ...(listing.app.sensitive === true ? { sensitive: true } : {}),
    kinds: [...listing.kinds],
    screenshots: cardScreenshots(listing.app.screenshots).map(toApiScreenshot)
  }
}

function toApiScreenshot(shot: Screenshot) {
  return {
    url: shot.url,
    ...(shot.width === undefined ? {} : { width: shot.width }),
    ...(shot.height === undefined ? {} : { height: shot.height }),
    ...(shot.device === undefined ? {} : { device: shot.device })
  }
}

/** One page of a search, as the endpoint answers it and as the page puts its first one in the island's cache. */
export function toSearchResponse(result: SearchResult): SearchResponse {
  return {
    results: result.listings.map(toApiListing),
    total: result.total,
    nextOffset: result.nextOffset,
    loose: result.isLoose === true,
    sources: (result.sources ?? []).map(toApiSource),
    sourcesTotal: result.sourcesTotal ?? 0
  }
}
