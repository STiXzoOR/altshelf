import type { Listing, Screenshot, SourceView } from '@altshelf/constants/catalog'
import type { SearchResponse } from '@/lib/api/search-schema'

/**
 * What `/api/v1/search` answers, as the views a component draws. The endpoint's optional fields may be `undefined`; a
 * view's may only be absent (`exactOptionalPropertyTypes`).
 */
function toScreenshot(shot: SearchResponse['results'][number]['screenshots'][number]): Screenshot {
  return {
    url: shot.url,
    ...(shot.width === undefined ? {} : { width: shot.width }),
    ...(shot.height === undefined ? {} : { height: shot.height }),
    ...(shot.device === undefined ? {} : { device: shot.device })
  }
}

export function fromApiListing(result: SearchResponse['results'][number]): Listing {
  return {
    app: {
      bundleId: result.bundleId,
      name: result.name,
      ...(result.subtitle === undefined ? {} : { subtitle: result.subtitle }),
      ...(result.developer === undefined ? {} : { developer: result.developer }),
      ...(result.beta === undefined ? {} : { beta: result.beta }),
      ...(result.tint === undefined ? {} : { tint: result.tint }),
      ...(result.iconUrl === undefined ? {} : { iconUrl: result.iconUrl }),
      ...(result.category === undefined ? {} : { category: result.category }),
      labels: result.labels,
      ...(result.sensitive === true ? { sensitive: true } : {}),
      screenshots: result.screenshots.map(toScreenshot)
    },
    kinds: result.kinds
  }
}

export function fromApiSource(source: SearchResponse['sources'][number]): SourceView {
  return {
    slug: source.slug,
    name: source.name,
    ...(source.iconUrl === undefined ? {} : { iconUrl: source.iconUrl }),
    ...(source.website === undefined ? {} : { website: source.website }),
    trust: source.trust,
    flags: source.flags,
    ...(source.sensitive === true ? { sensitive: true } : {}),
    health: source.health,
    appCount: source.appCount
  }
}
