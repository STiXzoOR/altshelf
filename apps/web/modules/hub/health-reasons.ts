import { FEED_ERROR_REASONS } from '@altshelf/core/feed-error'

/** Why a source could not be read, as far as a reader is told. */
export type HealthReason = 'slow' | 'gone' | 'refused' | 'server' | 'unreadable' | 'unknown'

/**
 * The word the indexer writes in front of each error it stores (`FetchErrorReason`), and what it comes to.
 *
 * `too-large` is left out: such a feed is refused for its size and never looked at, so nobody knows what it reads as.
 */
const REASONS: ReadonlyMap<string, HealthReason> = new Map<string, HealthReason>([
  ['timeout', 'slow'],
  ['dns', 'gone'],
  ['not-https', 'refused'],
  ['refused-address', 'refused'],
  ['too-many-redirects', 'refused'],
  ['http-error', 'server'],
  ...FEED_ERROR_REASONS.map((reason) => [reason, 'unreadable'] as const)
])

/**
 * A stored error as one of the reasons above.
 *
 * What follows the word is a status code, an address or a message of the runtime's, and none of it leaves the data layer.
 */
export function reasonOf(error: string | null): HealthReason {
  return REASONS.get(error?.split(':', 1)[0] ?? '') ?? 'unknown'
}
