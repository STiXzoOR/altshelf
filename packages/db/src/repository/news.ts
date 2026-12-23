/** The seam a source's news is read through. */
import { and, eq, isNull, lte, or, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { type AppRow, appsTable } from '../schema/apps.ts'
import { catalogTable } from '../schema/catalog.ts'
import { type NewsRow, newsTable } from '../schema/news.ts'
import { type SourceRow, sourcesTable } from '../schema/sources.ts'
import { decidedCategory } from './decided-category.ts'
import { inScope, overlaps, type StoreScope } from './scope.ts'
import { trustOrder } from './sources.ts'

/** A news item and the source that published it, which is what the hub's `/news` shows beside every card. */
export interface NewsWithSource extends NewsRow {
  sourceSlug: string
  /** Null until a run has read the feed; the page falls back to the slug, which is permanent and readable. */
  sourceName: string | null
  /** The source itself, so a card without a picture can stand the source's icon on the tint (2026-09-07). */
  source: SourceRow
  /** The app the item names, as the same source lists it and with the category the hub decided; null when it names none or one the source lacks. */
  app: AppRow | null
}

export const news = {
  /**
   * A source's news, newest first.
   *
   * An undated item sorts last rather than first, which SQLite would do in a descending order: an item the feed
   * gave no date would otherwise sit above today's announcement, which reads as the newest thing there is.
   */
  async forSource(db: Db, sourceId: string): Promise<NewsRow[]> {
    return db
      .select()
      .from(newsTable)
      .where(eq(newsTable.sourceId, sourceId))
      .orderBy(sql`${newsTable.date} is null, ${newsTable.date} desc`)
  },

  /**
   * The catalogue's news, newest first, across every source.
   *
   * The join to `sources` is the rule rather than a convenience: it carries the slug the card links to, and it
   * filters `blocked`, so a source that asked to be removed cannot keep publishing onto the hub's front page.
   * The join to `apps` is the lockup under the card (§19.7): the item names a bundle id, and only the same
   * source's listing of it is the app the item is about. Under a reader's store (ADR 0043) an item is kept when its
   * source has something the store can install, and the app is named only when the store can install it — the
   * scope sits in the join, so an uninstallable app leaves the chin empty rather than filling it with a lie.
   *
   * An item a mirror repeats, with the same title and the same date, is shown once, from the source a reviewer trusts
   * most. A source's own two items are never one.
   *
   * `now` is when the catalogue was last indexed, because a page is kept long after it is rendered (ADR 0048). Only a
   * catalogue no run has indexed has none, and then it is the moment of the read.
   */
  async recent(db: Db, limit: number, scope?: StoreScope, now: Date = new Date()): Promise<NewsWithSource[]> {
    const installable =
      scope === undefined
        ? undefined
        : sql`exists (select 1 from ${appsTable} where ${appsTable.sourceId} = ${sourcesTable.id} and ${overlaps(appsTable.kinds, scope.kinds)})`

    // An item the feed dates after now is pinned (CONTEXT.md): it leads its own source's news and stays out of
    // this feed, where a date in 2050 would sit first forever.
    const notPinned = or(isNull(newsTable.date), lte(newsTable.date, now))

    const copies = db
      .select({
        sourceId: newsTable.sourceId,
        identifier: newsTable.identifier,
        place:
          sql<number>`rank() over (partition by ${newsTable.title}, ${newsTable.date} order by ${trustOrder}, ${sourcesTable.slug})`.as(
            'place'
          )
      })
      .from(newsTable)
      .innerJoin(sourcesTable, and(eq(sourcesTable.id, newsTable.sourceId), eq(sourcesTable.blocked, false)))
      .where(and(notPinned, installable))
      .as('copies')

    const rows = await db
      .select({ item: newsTable, source: sourcesTable, app: appsTable, category: decidedCategory })
      .from(newsTable)
      .innerJoin(
        copies,
        and(eq(copies.sourceId, newsTable.sourceId), eq(copies.identifier, newsTable.identifier), eq(copies.place, 1))
      )
      .innerJoin(sourcesTable, eq(sourcesTable.id, newsTable.sourceId))
      .leftJoin(
        appsTable,
        and(
          eq(appsTable.sourceId, newsTable.sourceId),
          eq(appsTable.bundleId, newsTable.appBundleId),
          inScope(appsTable.kinds, scope)
        )
      )
      .leftJoin(catalogTable, eq(catalogTable.bundleId, appsTable.bundleId))
      .orderBy(sql`${newsTable.date} is null, ${newsTable.date} desc`)
      .limit(limit)

    return rows.map((row) => ({
      ...row.item,
      sourceSlug: row.source.slug,
      sourceName: row.source.name,
      source: row.source,
      app: row.app === null ? null : { ...row.app, category: row.category }
    }))
  }
}
