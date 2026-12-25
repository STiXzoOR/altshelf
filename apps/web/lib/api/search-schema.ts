/**
 * The search endpoint's query and its answer.
 *
 * The query is a closed set on purpose: a filter value the API does not know is refused rather than dropped,
 * because dropping it answers a different question from the one the URL asked and the caller never finds out.
 */
import { z } from 'zod'
import { STORE_IDS } from '@altshelf/constants/stores'
import { CATEGORIES } from '@altshelf/core/categories'
import { listingSchema, sourceSchema } from './schemas.ts'

const FLAGS = ['nsfw', 'tweaked', 'jailbreak'] as const

export const searchQuerySchema = z.object({
  /** Empty or absent is the whole catalogue under `sort`, newest first (§19.7): the Apps tab is never empty. */
  q: z.string().default(''),
  store: z.enum(STORE_IDS).optional(),
  category: z.string().min(1).optional(),
  /** A category to leave out. By name: a misspelt one would leave nothing out, and the caller would not know. */
  except: z.enum(CATEGORIES).optional(),
  source: z.string().min(1).optional(),
  flags: z.array(z.enum(FLAGS)).optional(),
  trust: z.enum(['official', 'developer', 'community', 'unverified']).optional(),
  sort: z.enum(['relevance', 'recent', 'name']).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional()
})

export const searchResponseSchema = z.object({
  results: z.array(listingSchema),
  total: z.number().int().min(0),
  /** Where the next page starts, or `null` at the end — which is how an infinite list knows to stop asking. */
  nextOffset: z.number().int().min(0).nullable(),
  /** No name holds what was typed, and the results are only the nearest names, the closest first. */
  loose: z.boolean(),
  /** The sources that match, on the first page of a search with no filter but the store. */
  sources: z.array(sourceSchema),
  sourcesTotal: z.number().int().min(0)
})

export type SearchResponse = z.infer<typeof searchResponseSchema>

/**
 * The query a URL is asking, or the reason it is not a query.
 *
 * Flags arrive either repeated (`flags=nsfw&flags=tweaked`) or listed (`flags=nsfw,tweaked`), because both are
 * what a hand-written client sends and neither is wrong. Everything else is a single value.
 */
export function searchQueryFrom(params: URLSearchParams): z.ZodSafeParseResult<z.infer<typeof searchQuerySchema>> {
  const flags = params
    .getAll('flags')
    .flatMap((value) => value.split(','))
    .map((value) => value.trim())
    .filter((value) => value !== '')

  const entries = Object.fromEntries(
    ['q', 'store', 'category', 'except', 'source', 'trust', 'sort', 'offset', 'limit']
      .map((key): [string, string | null] => [key, params.get(key)])
      .filter((entry) => entry[1] !== null)
  )

  return searchQuerySchema.safeParse(flags.length === 0 ? entries : { ...entries, flags })
}
