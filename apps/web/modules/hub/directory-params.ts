/**
 * The directory's state, which is the URL. §7.4.
 *
 * Two parsers with defaults, so the default view has a clean address and a copied link carries exactly the
 * filter and the page a visitor chose. `all` rather than absent for the trust, because the filter is a segmented
 * control with a chosen option at all times. An unknown trust or a page that is not a number falls back rather
 * than throwing, because a hand-edited address should render the page rather than a crash.
 */
import { parseAsInteger, parseAsStringLiteral } from 'nuqs/server'

export const TRUST_FILTERS = ['all', 'official', 'developer', 'community', 'unverified'] as const

export type TrustFilter = (typeof TRUST_FILTERS)[number]

export const directoryParsers = {
  trust: parseAsStringLiteral(TRUST_FILTERS).withDefault('all'),
  page: parseAsInteger.withDefault(1)
}
