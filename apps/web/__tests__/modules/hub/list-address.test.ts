import { describe, expect, it } from 'vitest'
import { type AppList, canonicalOf, listHref, placeOf } from '@/modules/hub/list-address'

/** A list's order and page are part of its path (ADR 0048, amended 2026-12-24). */
const UTILITIES: AppList = { path: '/categories/utilities', isPlain: true }
/** `/games` is the page of shelves, so its list has no address without an order. */
const GAMES: AppList = { path: '/games', isPlain: false }

describe('the address of a list', () => {
  it.each([
    [undefined, { order: 'sources', page: 1 }],
    [['recent'], { order: 'recent', page: 1 }],
    [['name', '1'], { order: 'name', page: 1 }],
    [['sources', '2'], { order: 'sources', page: 2 }],
    [['recent', '999'], { order: 'recent', page: 999 }]
  ])('reads %j as an order and a page', (segments, place) => {
    expect(placeOf(segments)).toEqual(place)
  })

  it.each([
    [['nonsense']],
    [['2']],
    [['recent', '0']],
    [['recent', '02']],
    [['recent', '-1']],
    [['recent', '1000']],
    [['recent', 'x']],
    [['recent', '2', '3']]
  ])('knows no list at %j', (segments) => {
    expect(placeOf(segments)).toBeUndefined()
  })

  it.each([
    ['sources', 1, '/categories/utilities', '/games/sources'],
    ['recent', 1, '/categories/utilities/recent', '/games/recent'],
    ['sources', 2, '/categories/utilities/sources/2', '/games/sources/2'],
    ['name', 3, '/categories/utilities/name/3', '/games/name/3']
  ] as const)('writes %s, page %i, in one way', (order, page, utilities, games) => {
    expect(listHref(UTILITIES, { order, page })).toBe(utilities)
    expect(listHref(GAMES, { order, page })).toBe(games)
  })

  it('is one page to a search engine whatever its order, and each page after the first is its own', () => {
    expect(canonicalOf(UTILITIES, { order: 'recent', page: 1 })).toBe('/categories/utilities')
    expect(canonicalOf(UTILITIES, { order: 'recent', page: 2 })).toBe('/categories/utilities/recent/2')
    expect(canonicalOf(GAMES, { order: 'name', page: 1 })).toBe('/games/sources')
  })
})
