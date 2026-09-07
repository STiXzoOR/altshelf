import { describe, expect, it } from 'vitest'
import { kindsFor, storesFor } from '../src/stores'

/**
 * Which client can install a listing, and which kinds a client installs. The second is what every catalogue read
 * filters by under a reader's store (ADR 0043), so a wrong answer here hides an app from the people who can install
 * it — or offers one to people who cannot.
 */

describe('kindsFor', () => {
  it('names the marketplace kind for PAL', () => {
    expect(kindsFor('pal')).toEqual(['pal'])
  })

  it('names the archive kind for both sideloading clients', () => {
    expect(kindsFor('classic')).toEqual(['ipa'])
    expect(kindsFor('sidestore')).toEqual(['ipa'])
  })
})

describe('storesFor', () => {
  it('offers PAL alone for a marketplace listing', () => {
    expect(storesFor(['pal'])).toEqual(['pal'])
  })

  it('offers both sideloading clients for an ipa listing', () => {
    expect(storesFor(['ipa'])).toEqual(['classic', 'sidestore'])
  })

  it('offers every client for a listing carrying both kinds', () => {
    expect(storesFor(['pal', 'ipa'])).toEqual(['pal', 'classic', 'sidestore'])
  })

  it('offers none when the feed said nothing that could be read', () => {
    expect(storesFor([])).toEqual([])
  })
})
