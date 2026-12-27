/**
 * The shape of a declined entry, apart from the file it lives in.
 *
 * Split from `declined.ts` because that module computes the file's path from `import.meta.dirname` the moment it
 * loads, and a serverless bundle has no directory to compute from: the submit action, which only needs the shape
 * and the bundled list, must be able to import this without ever touching the reader.
 *
 * Ids are normalised source ids, not URLs — the same identity the registry and the database use, so a trailing
 * slash or a `www.` cannot walk a refused source back in through a different spelling.
 */
import * as z from 'zod'

export const declinedSchema = z.array(
  z.strictObject({
    /** A normalised source id: host, optional port and path. No scheme, and therefore no `//`. */
    id: z
      .string()
      .min(1)
      .refine((value) => !value.includes('://'), 'must be a normalised source id, not a URL'),
    reason: z.string().min(1),
    at: z.iso.date()
  })
)

export type Declined = z.infer<typeof declinedSchema>[number]
