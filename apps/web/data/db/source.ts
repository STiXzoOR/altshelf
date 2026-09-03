/**
 * A source, read from the database under its cache tag.
 *
 * Spec §7.2 fixes the tag: the indexer calls `revalidateTag('source:<slug>')` for every source a run changed, so a
 * tag that does not match is invisible — the source updates, the page keeps serving what it had, and nothing
 * fails. `cacheLife('hours')` is the floor under that, never the mechanism.
 */
import { cacheLife, cacheTag } from 'next/cache'
import { sources } from '@altshelf/db/repository/sources'
import { handle } from '../database.ts'
import { type SourceDetail, toSourceDetail } from '../types.ts'

export async function sourceOf(slug: string): Promise<SourceDetail | null> {
  'use cache'
  cacheTag(`source:${slug}`)
  cacheLife('hours')

  // `undefined` from the repository means no visible source: either nobody has that slug, or it is blocked. The
  // page cannot tell them apart, which is the point — a blocked source is not there.
  const row = await sources.bySlug(handle(), slug)
  return row === undefined ? null : toSourceDetail(row)
}
