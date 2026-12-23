/**
 * Whose artwork may stand on a share card, by the same answers that decide what a page blurs and what Today may show.
 *
 * A lookup that finds nothing answers no: what a card shows is what is known to be fit for it.
 */
import { catalog } from '@altshelf/db/repository/catalog'
import { catalogLabels, isMatureSource, isUnread } from '@altshelf/db/repository/listing-labels'
import { sources } from '@altshelf/db/repository/sources'
import type { SourceRow } from '@altshelf/db/schema/sources'
import { handle } from '../database.ts'

/** Stricter than Today's rule: a card leaves AltShelf, so a source nobody can vouch for today has no artwork on one. */
const mayShow = (source: SourceRow | undefined): boolean =>
  source !== undefined && !source.blocked && !isMatureSource(source) && !isUnread(source)

/** The keys that pass, in the order they were asked for. */
async function passing(
  keys: readonly string[],
  passes: (key: string) => Promise<boolean>
): Promise<ReadonlySet<string>> {
  const answers = await Promise.all(keys.map(passes))

  return new Set(keys.filter((_key, index) => answers[index] === true))
}

export function shownSourcesOf(slugs: readonly string[]): Promise<ReadonlySet<string>> {
  const db = handle()

  return passing(slugs, async (slug) => mayShow(await sources.bySlug(db, slug)))
}

export function shownAppsOf(bundleIds: readonly string[]): Promise<ReadonlySet<string>> {
  const db = handle()

  return passing(bundleIds, async (bundleId) => {
    const row = await catalog.byBundleId(db, bundleId)

    return (
      row !== undefined &&
      !catalogLabels(row).includes('mature') &&
      mayShow(await sources.byId(db, row.canonicalSourceId))
    )
  })
}
