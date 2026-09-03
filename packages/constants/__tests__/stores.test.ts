import { describe, expect, it } from 'vitest'
import { storesFor } from '../src/stores'

/**
 * Which client can install a listing. The answer drives `data-stores`, which is what the store switch filters rows
 * on, so a wrong answer here hides an app from the people who can install it — or offers one to people who cannot.
 */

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
