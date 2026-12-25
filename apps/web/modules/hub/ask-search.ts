import type { SearchQuery } from '@/data/hub-types'
import type { SearchResponse } from '@/lib/api/search-schema'
import { searchPath } from '@/modules/hub/search-key'

/**
 * One page of a search, from the browser.
 *
 * Typed rather than parsed. The handler validates its own payload against `searchResponseSchema` before it serialises, so
 * a second check here would prove nothing the server has not already proved, and it would put the whole of zod,
 * ninety-seven kilobytes of it, into every visitor's browser.
 */
export async function askSearch(query: SearchQuery, signal?: AbortSignal): Promise<SearchResponse> {
  const response = await fetch(searchPath(query), signal === undefined ? {} : { signal })
  if (!response.ok) {
    throw new Error(`search failed with ${response.status}`)
  }
  return (await response.json()) as SearchResponse
}
