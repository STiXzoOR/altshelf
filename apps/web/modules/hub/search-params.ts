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

const STORES = ['all', 'pal', 'classic', 'sidestore'] as const
const FLAGS = ['nsfw', 'tweaked', 'jailbreak'] as const
const TRUSTS = ['official', 'developer', 'community', 'unverified'] as const
const SORTS = ['relevance', 'recent', 'name'] as const

export const searchParsers = {
  q: parseAsString.withDefault(''),
  // `all` rather than absent: the store switch is a segmented control with a chosen option at all times, and the
  // absence of a filter is one of its four positions rather than a missing value.
  store: parseAsStringLiteral(STORES).withDefault('all'),
  category: parseAsString,
  source: parseAsString,
  flags: parseAsArrayOf(parseAsStringLiteral(FLAGS)).withDefault([]),
  trust: parseAsStringLiteral(TRUSTS),
  sort: parseAsStringLiteral(SORTS).withDefault('relevance')
}
