import type { SearchQuery } from '@/data/hub-types'

/**
 * The cache key one search is stored under, and the address it is fetched from.
 *
 * Both are derived from the same object so the page's prefetch and the island's fetch cannot key the same query
 * two different ways — which shows up as the first view fetching what the server already rendered.
 */
export const searchKey = (query: SearchQuery): readonly unknown[] => ['search', searchPath(query)]

export function searchPath(query: SearchQuery): string {
  const params = new URLSearchParams({ q: query.q })
  if (query.store !== undefined) {
    params.set('store', query.store)
  }
  if (query.category !== undefined) {
    params.set('category', query.category)
  }
  if (query.except !== undefined) {
    params.set('except', query.except)
  }
  if (query.source !== undefined) {
    params.set('source', query.source)
  }
  if (query.trust !== undefined) {
    params.set('trust', query.trust)
  }
  if (query.sort !== undefined) {
    params.set('sort', query.sort)
  }
  if (query.flags !== undefined && query.flags.length > 0) {
    params.set('flags', query.flags.join(','))
  }
  if (query.offset !== undefined && query.offset > 0) {
    params.set('offset', String(query.offset))
  }
  if (query.limit !== undefined) {
    params.set('limit', String(query.limit))
  }

  return `/api/v1/search?${params.toString()}`
}
