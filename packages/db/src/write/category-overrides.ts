/**
 * Makes the `category_overrides` table agree with the registry file.
 *
 * Replaced whole rather than merged, because an override that left the file has to stop applying. It returns the
 * bundle ids whose answer may now differ, which is what the caller has to recompute: an override is a fact about an
 * app no feed mentions, so nothing else about the run would touch its catalogue row.
 */
import type { Category } from '@altshelf/core/categories'
import type { Db } from '../database.ts'
import { categoryOverridesTable } from '../schema/category-overrides.ts'

export async function syncCategoryOverrides(db: Db, overrides: Readonly<Record<string, Category>>): Promise<string[]> {
  const rows = await db.select().from(categoryOverridesTable)
  const before = new Map(rows.map((row) => [row.bundleId, row.category]))
  const after = new Map(Object.entries(overrides))

  await db.delete(categoryOverridesTable)
  if (after.size > 0) {
    await db.insert(categoryOverridesTable).values([...after].map(([bundleId, category]) => ({ bundleId, category })))
  }

  return [...new Set([...before.keys(), ...after.keys()])]
    .filter((bundleId) => before.get(bundleId) !== after.get(bundleId))
    .toSorted()
}
