import { createSearchParamsCache } from 'nuqs/server'
import { describe, expect, it } from 'vitest'
import { searchParsers } from '@/modules/hub/search-params'

/**
 * The URL is the state. §7.4.
 *
 * A default that serialises is a default that puts `?sort=relevance` in every URL a visitor copies, and a value
 * outside the closed set is a crash on a hand-edited address rather than the page the visitor expected.
 */
const parse = (search: string) =>
  createSearchParamsCache(searchParsers).parse(Object.fromEntries(new URLSearchParams(search)))

describe('the browse URL state', () => {
  it('reads a query', () => {
    expect(parse('q=delta').q).toBe('delta')
  })

  it('defaults every filter to the whole catalogue', () => {
    const state = parse('')

    expect(state).toEqual({
      q: '',
      category: null,
      source: null,
      flags: [],
      trust: null,
      sort: 'relevance'
    })
  })

  it('falls back to the default on a value outside the closed set', () => {
    // A hand-edited address must render the page rather than throw. §7.4's filters are closed sets, and an
    // unknown value means the same as no value.
    expect(parse('sort=sideways').sort).toBe('relevance')
    expect(parse('trust=vibes').trust).toBeNull()
  })

  it('carries no store: the store is a cookie the server reads, never the address (ADR 0043)', () => {
    expect(parse('store=pal')).not.toHaveProperty('store')
  })

  it('reads several flags at once', () => {
    expect(parse('flags=nsfw,tweaked').flags).toEqual(['nsfw', 'tweaked'])
  })

  it('drops a flag it does not know rather than failing the whole address', () => {
    expect(parse('flags=nsfw,sparkly').flags).toEqual(['nsfw'])
  })
})
