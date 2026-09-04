/**
 * Sources that were reviewed and refused, read from the file.
 *
 * This list is the reason a refusal sticks. The crawler proposes anything it finds that is not already in the
 * registry, so without a record of what was turned down it would re-propose the same dead host every week and a
 * reviewer would refuse it again from scratch, with no memory of why the first refusal happened.
 *
 * The shape lives in `declined-schema.ts`; this module is the reader, and it runs only where the folder is.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { type Declined, declinedSchema } from './declined-schema.ts'

export const DECLINED_FILE = join(import.meta.dirname, '../registry/declined.json')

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
