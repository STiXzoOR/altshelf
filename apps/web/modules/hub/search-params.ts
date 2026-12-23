/**
 * The browse page's state, which is the URL. §7.4.
 *
 * Every parser has a default, and `nuqs` leaves a value equal to its default out of the address — so the default
 * view has a clean URL and a link a visitor copies carries exactly the filters they set. Every filter is a closed
 * set: an unknown value falls back to the default rather than throwing, because a hand-edited address should
 * render the page rather than a crash.
 *
 * Keyed exactly as `/api/v1/search` reads its query string, so the page and the endpoint cannot drift.
 */
import { parseAsArrayOf, parseAsString, parseAsStringLiteral } from 'nuqs/server'

const FLAGS = ['nsfw', 'tweaked', 'jailbreak'] as const
const TRUSTS = ['official', 'developer', 'community', 'unverified'] as const
const SORTS = ['relevance', 'recent', 'name'] as const

export const searchParsers = {
  q: parseAsString.withDefault(''),
  // No store here: the store is a cookie and a hidden part of the path (ADR 0048), so a shared link never carries the sharer's.
  category: parseAsString,
  source: parseAsString,
  flags: parseAsArrayOf(parseAsStringLiteral(FLAGS)).withDefault([]),
  trust: parseAsStringLiteral(TRUSTS),
  sort: parseAsStringLiteral(SORTS).withDefault('relevance')
}

/** The address the browse page reads. */
export type SearchState = {
  q: string
  category: string | null
  source: string | null
  flags: readonly (typeof FLAGS)[number][]
  trust: (typeof TRUSTS)[number] | null
  sort: (typeof SORTS)[number]
}

/**
 * Whether the address asks for nothing at all — no word, no category, no source, no trust, no flag, no sort — which
 * is when `/apps` is the App Store's Apps page of shelves rather than a list (§20.8). The store is not a question
 * the address asks: every page, the shelves and the list alike, is the reader's store's.
 */
export const isFront = (state: SearchState): boolean =>
  state.q === '' &&
  state.category === null &&
  state.source === null &&
  state.trust === null &&
  state.flags.length === 0 &&
  state.sort === 'relevance'
