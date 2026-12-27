/** When each page last changed, for the sitemap. */
import { catalog } from '@altshelf/db/repository/catalog'
import { news } from '@altshelf/db/repository/news'
import { sources } from '@altshelf/db/repository/sources'
import { handle } from '../../database.ts'
import type { CatalogPart, Change, StoryChange } from '../../hub-types.ts'
import { instantOf } from '../instant.ts'

/** A day, or nothing for one that is unknown or after the last run: a search engine stops believing a wrong date. */
const changedOn = (at: Date | null, now: Date | null): Pick<Change, 'changed'> =>
  at === null || (now !== null && at > now) ? {} : { changed: at.toISOString().slice(0, 10) }

export async function appChangesOf(part: CatalogPart): Promise<readonly Change[]> {
  const [rows, now] = await Promise.all([catalog.changes(handle(), part), instantOf()])

  return rows.map((row) => ({ id: row.bundleId, ...changedOn(row.changedAt, now) }))
}

export async function sourceIdsOf(): Promise<Readonly<Record<string, string>>> {
  return Object.fromEntries((await sources.all(handle())).map((row) => [row.id, row.slug]))
}

export async function sourceChangesOf(): Promise<readonly Change[]> {
  const [rows, now] = await Promise.all([sources.changes(handle()), instantOf()])

  // The page of a source with no apps says only that, and a search engine takes it for one that is missing.
  return rows.filter((row) => row.appCount > 0).map((row) => ({ id: row.slug, ...changedOn(row.changedAt, now) }))
}

export async function sourceNewsChangesOf(): Promise<readonly Change[]> {
  const now = await instantOf()

  return (await news.newestOfEach(handle(), now)).map((row) => ({ id: row.sourceSlug, ...changedOn(row.date, now) }))
}

export async function storyChangesOf(): Promise<readonly StoryChange[]> {
  const [rows, now] = await Promise.all([news.originals(handle()), instantOf()])

  return rows.map((row) => ({ slug: row.sourceSlug, id: row.identifier, ...changedOn(row.date, now) }))
}
