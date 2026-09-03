/** The seam a source's news is read through. */
import { eq, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { type NewsRow, newsTable } from '../schema/news.ts'

export const news = {
  /**
   * A source's news, newest first.
   *
   * `nulls last` rather than Drizzle's `desc`, which takes the Postgres default of nulls first: an item the feed
   * gave no date would otherwise sit above today's announcement, which reads as the newest thing there is.
   */
  async forSource(db: Db, sourceId: string): Promise<NewsRow[]> {
    return db
      .select()
      .from(newsTable)
      .where(eq(newsTable.sourceId, sourceId))
      .orderBy(sql`${newsTable.date} desc nulls last`)
  }
}
