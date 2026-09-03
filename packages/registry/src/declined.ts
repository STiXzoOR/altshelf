/**
 * Sources that were reviewed and refused.
 *
 * This list is the reason a refusal sticks. The milestone 6 crawler proposes anything it finds that is not already
 * in the registry, so without a record of what was turned down it would re-propose the same dead host every week and
 * a reviewer would refuse it again from scratch, with no memory of why the first refusal happened.
 *
 * Ids are normalised source ids, not URLs — the same identity the registry and the database use, so a trailing
 * slash or a `www.` cannot walk a refused source back in through a different spelling.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as z from 'zod'
import { normalizeSourceId } from '@altshelf/core/source-id'

export const DECLINED_FILE = join(import.meta.dirname, '../registry/declined.json')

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

export async function loadDeclined(file: string = DECLINED_FILE): Promise<Declined[]> {
  let contents: string
  try {
    contents = await readFile(file, 'utf8')
  } catch (error) {
    // A repository that has never declined anything has no file, and that is not a failure.
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return []
    }
    throw error
  }

  return declinedSchema.parse(JSON.parse(contents))
}

/** Takes a URL rather than an id, because every caller has one and normalising it here is what makes the check safe. */
export function isDeclined(declined: readonly Declined[], url: string): boolean {
  const id = normalizeSourceId(url)
  return declined.some((entry) => entry.id === id)
}
