/**
 * A source's news, read from the database under its cache tag.
 *
 * Tagged with the source rather than with anything of its own: news arrives in the same feed as the apps and is
 * replaced wholesale by the same fetch, so there is nothing finer to invalidate.
 */
import { cacheLife, cacheTag } from 'next/cache'
import { news } from '@altshelf/db/repository/news'
import { sources } from '@altshelf/db/repository/sources'
import { handle } from '../database.ts'
import { type NewsItem, toNewsItem } from '../types.ts'

export async function newsOf(slug: string): Promise<readonly NewsItem[]> {
  'use cache'
  cacheTag(`source:${slug}`)
  cacheLife('hours')

  const db = handle()
  const source = await sources.bySlug(db, slug)
  if (source === undefined) {
    return []
  }
  return (await news.forSource(db, source.id)).map(toNewsItem).filter((item) => item !== null)
}
