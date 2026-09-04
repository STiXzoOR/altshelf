/**
 * What the public API answers with, as schemas rather than as prose.
 *
 * Every handler validates its own payload against one of these before serialising, so a field that stopped being
 * returned fails in CI rather than in somebody's client. `/about#api` is generated from the same schemas, which is
 * what stops the documentation describing a field the API does not return.
 */
import { z } from 'zod'

/** One app, as every endpoint lists it. Deliberately the catalogue's own view: one row per bundle id. */
export const listingSchema = z.object({
  bundleId: z.string(),
  name: z.string(),
  iconUrl: z.string().optional(),
  category: z.string().optional(),
  /** Whether a source carrying it is flagged `nsfw`, so a client can blur its artwork as the site does. */
  sensitive: z.boolean().optional(),
  /** What a client can install: `pal` for an ADP directory, `ipa` for a signed archive. */
  kinds: z.array(z.enum(['pal', 'ipa']))
})

/** Every error the API returns, in one shape, so a client can read a failure without guessing. */
export const errorSchema = z.object({
  error: z.string(),
  /** What was wrong with the request, when the request was the problem. */
  detail: z.string().optional()
})
