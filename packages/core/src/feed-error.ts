/**
 * The one thing `parseFeed` throws.
 *
 * A feed variant is never an error - it is repaired and warned about. `FeedError` means the body is not a feed at
 * all: it is empty, it is a web page served with status 200 (35 of the 170 live feeds surveyed on 2026-09-02 did
 * exactly that), or it is JSON that is not describing a source. The `reason` is what lets the indexer decide
 * whether to retry, to back off, or to mark a source dead.
 */

export const FEED_ERROR_REASONS = [
  /** Nothing, or only whitespace. */
  'empty',
  /** Not parseable as JSON or JSON5. */
  'not-json',
  /** A web page. Almost always a 404 or an interstitial served with status 200. */
  'html',
  /** Valid JSON, but not describing a source. */
  'not-a-feed'
] as const

export type FeedErrorReason = (typeof FEED_ERROR_REASONS)[number]

export class FeedError extends Error {
  readonly reason: FeedErrorReason
  /** The URL the body was fetched from, so a log line identifies the source without extra plumbing. */
  readonly url: string

  constructor(reason: FeedErrorReason, url: string, message?: string) {
    super(message ?? `${url} is not a feed: ${reason}`)
    this.name = 'FeedError'
    this.reason = reason
    this.url = url
  }
}
