/**
 * Where a list of apps lives: its order and its page are part of its path (ADR 0048, amended 2026-12-24).
 *
 * They were a query, and the edge keeps a copy for every query anybody makes up. A path has a few right answers, each kept
 * once, and what is behind a `?` changes nothing.
 */
export const LIST_ORDERS = ['sources', 'recent', 'name'] as const

type ListOrder = (typeof LIST_ORDERS)[number]

/** One page of a list in one order. Pages count from one. */
export interface ListPlace {
  order: ListOrder
  page: number
}

export interface AppList {
  /** Where the list is, without its order: `/categories/utilities`. */
  path: string
  /** Whether that path is the list itself, by most sources. `/games` is a page of shelves, and its list is under it. */
  isPlain: boolean
}

/** Two to four digits would be tens of thousands of apps; none is written with a zero in front. */
const PAGE = /^[1-9]\d{0,2}$/

/** The place a path's last segments name, or nothing for one no list has. */
export function placeOf(segments: readonly string[] | undefined): ListPlace | undefined {
  const [word = 'sources', page = '1', ...rest] = segments ?? []
  const order = LIST_ORDERS.find((known) => known === word)

  return order === undefined || !PAGE.test(page) || rest.length > 0 ? undefined : { order, page: Number(page) }
}

/** The one address of a place, which says nothing that goes without saying. */
export function listHref(list: AppList, place: ListPlace): string {
  if (place.page > 1) {
    return `${list.path}/${place.order}/${String(place.page)}`
  }

  return place.order === 'sources' && list.isPlain ? list.path : `${list.path}/${place.order}`
}

/** The address a search engine files a place under. An order holds the same apps as the list, and a further page others. */
export const canonicalOf = (list: AppList, place: ListPlace): string =>
  listHref(list, place.page > 1 ? place : { order: 'sources', page: 1 })

/** Whether a place is the list's apps again in another order, from page 2. An order's first page has the list's address. */
export const isReordered = (place: ListPlace): boolean => place.page > 1 && place.order !== 'sources'

/** Whether a path's last segments write a place the one way it is written. */
export const isWrittenOut = (list: AppList, segments: readonly string[] | undefined, place: ListPlace): boolean =>
  [list.path, ...(segments ?? [])].join('/') === listHref(list, place)
