/** A page's now, for whichever of the two seams it reads through (ADR 0048). */
import { sources } from '@altshelf/db/repository/sources'
import { now } from '@/lib/clock'
import { handle } from '../database.ts'

/** When the catalogue was last indexed, or `null` before the first run. */
export async function instantOf(): Promise<Date | null> {
  const lastIndexedAt = await sources.lastIndexedAt(handle())
  return lastIndexedAt === null ? null : now(lastIndexedAt)
}
