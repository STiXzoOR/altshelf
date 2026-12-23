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
 *
 * Labels are the opposite: they describe the recommended copy and nothing else, so another source's changed build
 * does not label the developer's own (ADR 0047).
 *
 * The category is decided rather than copied, from the feeds and from what the snapshot holds beside them: the
 * reviewed overrides and the App Store's genres (`decide-category.ts`).
 */
import { count, eq, gte, inArray, isNotNull, sql } from 'drizzle-orm'
import { normalizeCategory } from '@altshelf/core/categories'
import type { Db } from '../database.ts'
import { listingLabels } from '../repository/listing-labels.ts'
import { appStoreFactsTable } from '../schema/app-store-facts.ts'
import { type AppRow, appsTable } from '../schema/apps.ts'
import { catalogTable } from '../schema/catalog.ts'
import { categoryOverridesTable } from '../schema/category-overrides.ts'
import { emulatorOverridesTable } from '../schema/emulator-overrides.ts'
import { TRUST_RANK } from '../schema/enums.ts'
import { type SourceRow, sourcesTable } from '../schema/sources.ts'
import { decideCategory } from './decide-category.ts'
import { decideEmulator } from './decide-emulator.ts'

interface Carrier {
  app: AppRow
  source: SourceRow
}

const rankOf = (source: SourceRow): number => TRUST_RANK[source.trust] ?? 3

/** How many rows one upsert carries. */
const BATCH = 500

/** A subtitle this many apps of one source share says something about the source and nothing about the app. */
const STAMPED_ON = 10

const listingLine = (sourceId: string, subtitle: string | null): string => `${sourceId}\u0000${subtitle}`

/** The subtitles each source stamps on its apps, as `listingLine` keys. */
async function stampedSubtitles(db: Db): Promise<Set<string>> {
  const rows = await db
    .select({ sourceId: appsTable.sourceId, subtitle: appsTable.subtitle })
    .from(appsTable)
    .where(isNotNull(appsTable.subtitle))
    .groupBy(appsTable.sourceId, appsTable.subtitle)
    .having(gte(count(), STAMPED_ON))
  return new Set(rows.map((row) => listingLine(row.sourceId, row.subtitle)))
}

/** Every column a recompute writes, taken from the row that conflicted, so a batch upsert updates as an insert would. */
const EXCLUDED = {
  canonicalSourceId: sql`excluded.canonical_source_id`,
  sourceIds: sql`excluded.source_ids`,
  sourceCount: sql`excluded.source_count`,
  name: sql`excluded.name`,
  subtitle: sql`excluded.subtitle`,
  developer: sql`excluded.developer`,
  screenshots: sql`excluded.screenshots`,
  iconUrl: sql`excluded.icon_url`,
  tint: sql`excluded.tint`,
  category: sql`excluded.category`,
  categoryFrom: sql`excluded.category_from`,
  emulator: sql`excluded.emulator`,
  kinds: sql`excluded.kinds`,
  latestDate: sql`excluded.latest_date`,
  flags: sql`excluded.flags`,
  labels: sql`excluded.labels`,
  minTrustRank: sql`excluded.min_trust_rank`
}

/**
 * Whether an upgrade has asked for this feed to be read again and no run has managed to (`snapshot/upgrade.ts`). Its
 * `feed_nsfw` is then the column's default and not the feed's word.
 */
const isUnread = (source: SourceRow): boolean => source.contentHash === null && source.lastChangedAt !== null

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

  const facts = await db
    .select()
    .from(appStoreFactsTable)
    .where(inArray(appStoreFactsTable.bundleId, [...bundleIds]))
  const genreOf = new Map(facts.map((fact) => [fact.bundleId, fact.genre]))
  const categoryOverrides = await db.select().from(categoryOverridesTable)
  const categoryOverrideOf = new Map(categoryOverrides.map((override) => [override.bundleId, override.category]))
  const emulatorOverrides = await db.select().from(emulatorOverridesTable)
  const emulatorOverrideOf = new Map(emulatorOverrides.map((override) => [override.bundleId, override.emulator]))

  const stamped = await stampedSubtitles(db)

  const rows: (typeof catalogTable.$inferInsert)[] = []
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

    // What the listing says about the app itself, which is what the keyword rules may read.
    const ownSubtitle = stamped.has(listingLine(winner.source.id, winner.app.subtitle))
      ? undefined
      : (winner.app.subtitle ?? undefined)
    const decision = decideCategory({
      override: categoryOverrideOf.get(bundleId),
      declared: normalizeCategory(winner.app.category),
      othersDeclared: ordered.slice(1).map((carrier) => normalizeCategory(carrier.app.category)),
      appStoreGenre: genreOf.get(bundleId) ?? undefined,
      name: winner.app.name,
      subtitle: ownSubtitle
    })

    rows.push({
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
      category: decision.category,
      categoryFrom: decision.from,
      emulator: decideEmulator({
        override: emulatorOverrideOf.get(bundleId),
        category: decision.category,
        name: winner.app.name,
        subtitle: ownSubtitle,
        description: winner.app.description ?? undefined
      }),
      kinds: [...kinds],
      latestDate: latestDate ?? null,
      flags: [...flags],
      // Until the feed has had its say, a flag on any carrier keeps the app mature, so an offline feed loses no blur.
      labels: listingLabels(winner.app, {
        flags: winner.source.flags,
        feedNsfw: winner.source.feedNsfw || (isUnread(winner.source) && flags.has('nsfw'))
      }),
      minTrustRank: Math.min(...group.map((carrier) => rankOf(carrier.source)))
    })
  }

  // One statement per batch rather than one per row: a recompute of the whole catalogue is six thousand rows, and
  // six thousand round trips to a pooled Postgres is minutes where a few hundred multi-row upserts are seconds.
  for (let start = 0; start < rows.length; start += BATCH) {
    await db
      .insert(catalogTable)
      .values(rows.slice(start, start + BATCH))
      .onConflictDoUpdate({ target: catalogTable.bundleId, set: EXCLUDED })
  }

  return byBundle.size
}
