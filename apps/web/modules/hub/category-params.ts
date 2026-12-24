/**
 * A category's state, which is the URL (redesign §5): the order of its list, and the page of it.
 *
 * Both have defaults, so the page a tile leads to has a clean address, and a hand-edited one renders the page rather than
 * a crash, as the directory's do.
 */
import { parseAsInteger, parseAsStringLiteral } from 'nuqs/server'

const CATEGORY_SORTS = ['sources', 'recent', 'name'] as const

export type CategorySort = (typeof CATEGORY_SORTS)[number]

export const categoryParsers = {
  sort: parseAsStringLiteral(CATEGORY_SORTS).withDefault('sources'),
  page: parseAsInteger.withDefault(1)
}
