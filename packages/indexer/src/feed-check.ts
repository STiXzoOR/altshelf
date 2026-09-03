/**
 * Fetches a source and asks `@altshelf/core` whether what came back is a feed.
 *
 * Separate from the fetcher because "did it respond" and "is it a feed" are different questions with different
 * answers. About 35 of the 287 seeded URLs serve an HTML holding page with status 200 — a fetcher reports those as
 * a complete success, and only a parse tells you the source is dead.
 *
 * This is what `pnpm registry:lint --fetch` calls, so a reviewer sees one line per broken source on the pull
 * request rather than discovering it on the next indexing run.
 */
import { FeedError } from '@altshelf/core/feed-error'
import { parseFeed } from '@altshelf/core/parse'
import { fetchFeed, type FetchFeedOptions } from './fetcher.ts'

export interface FeedCheck {
  ok: boolean
  message?: string
}

export async function checkFeed(url: string, options: FetchFeedOptions = {}): Promise<FeedCheck> {
  const outcome = await fetchFeed(url, options)

  if (outcome.status === 'error') {
    return { ok: false, message: `${outcome.reason}: ${outcome.message}` }
  }

  // Nothing was sent because nothing changed, which means the last body was fine.
  if (outcome.status === 'unchanged') {
    return { ok: true }
  }

  try {
    parseFeed(outcome.bytes, { url })
    return { ok: true }
  } catch (error) {
    if (error instanceof FeedError) {
      return { ok: false, message: `${error.reason}: ${error.message}` }
    }
    return { ok: false, message: error instanceof Error ? error.message : 'did not parse as a feed' }
  }
}
