/**
 * Collapses every source's listing of an app into the hub's one view of it.
 *
 * `apps` answers "what does this source say about this app". This answers "what is this app, and who carries it",
 * which is what search, browse and the app page read. The rule for whose text and artwork win is spec §6's, in
 * order: highest trust, then the newest latest-version date, then the source carrying more apps.
 *
 * Flags are the union rather than the canonical source's, because an app is as flagged as the most flagged source
 * offering it. Taking only the winner's would let a clean developer listing hide that the same binary is also
 * served by a piracy source, which is exactly what the notice dialog exists to prevent.
 */
import { eq, inArray } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { type AppRow, appsTable } from '../schema/apps.ts'
import { catalogTable } from '../schema/catalog.ts'
import { TRUST_RANK } from '../schema/enums.ts'
import { type SourceRow, sourcesTable } from '../schema/sources.ts'

interface Carrier {
  app: AppRow
  source: SourceRow
}

const rankOf = (source: SourceRow): number => TRUST_RANK[source.trust] ?? 3

/** Spec §6, in order. Returns negative when `left` should be canonical. */
function betterCarrier(left: Carrier, right: Carrier): number {
  const byTrust = rankOf(left.source) - rankOf(right.source)
  if (byTrust !== 0) {
    return byTrust
  }

  const byDate = (right.app.latestDate?.getTime() ?? 0) - (left.app.latestDate?.getTime() ?? 0)
  if (byDate !== 0) {
    return byDate
  }

  return right.source.appCount - left.source.appCount
}

export async function recomputeCatalog(db: Db, bundleIds: readonly string[]): Promise<number> {
  if (bundleIds.length === 0) {
    return 0
  }

  const carriers = await db
    .select({ app: appsTable, source: sourcesTable })
    .from(appsTable)
    .innerJoin(sourcesTable, eq(appsTable.sourceId, sourcesTable.id))
    .where(inArray(appsTable.bundleId, [...bundleIds]))

  const byBundle = new Map<string, Carrier[]>()
  for (const carrier of carriers) {
    // A blocked source is not on the site, so it neither wins the listing nor counts towards how many carry the app.
    if (carrier.source.blocked) {
      continue
    }
    byBundle.set(carrier.app.bundleId, [...(byBundle.get(carrier.app.bundleId) ?? []), carrier])
  }

  // Anything asked about that nobody carries any more leaves the catalogue; otherwise a removed app stays
  // searchable and its page 404s from the link.
  const orphaned = bundleIds.filter((bundleId) => !byBundle.has(bundleId))
  if (orphaned.length > 0) {
    await db.delete(catalogTable).where(inArray(catalogTable.bundleId, orphaned))
  }

  for (const [bundleId, group] of byBundle) {
    const ordered = group.toSorted(betterCarrier)
    const winner = ordered[0]
    if (winner === undefined) {
      continue
    }

    const flags = new Set(group.flatMap((carrier) => carrier.source.flags))
    const kinds = new Set(group.flatMap((carrier) => carrier.app.kinds))
    const latestDate = group
      .map((carrier) => carrier.app.latestDate)
      .filter((date) => date !== null)
      .toSorted((left, right) => right.getTime() - left.getTime())[0]

    const values = {
      bundleId,
      canonicalSourceId: winner.source.id,
      sourceIds: group.map((carrier) => carrier.source.id).toSorted(),
      sourceCount: group.length,
      name: winner.app.name,
      subtitle: winner.app.subtitle,
      developer: winner.app.developer,
      screenshots: winner.app.screenshots,
      iconUrl: winner.app.iconUrl,
      tint: winner.app.tint,
      category: winner.app.category,
      kinds: [...kinds],
      latestDate: latestDate ?? null,
      flags: [...flags],
      minTrustRank: Math.min(...group.map((carrier) => rankOf(carrier.source)))
    }

    await db.insert(catalogTable).values(values).onConflictDoUpdate({ target: catalogTable.bundleId, set: values })
  }

  return byBundle.size
}
