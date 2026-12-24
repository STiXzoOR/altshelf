import { describe, expect, it } from 'vitest'
import { canAddSource, clientFor, getModeFor, homeOf, kindsFor, STORE_IDS, storesFor } from '../src/stores'

/**
 * Which client can install a listing, and which kinds a client installs. The second is what every catalogue read
 * filters by under a reader's store (ADR 0043), so a wrong answer here hides an app from the people who can install
 * it — or offers one to people who cannot.
 */

describe('kindsFor', () => {
  it('names the marketplace kind for PAL', () => {
    expect(kindsFor('pal')).toEqual(['pal'])
  })

  it('names the archive kind for AltStore Classic and SideStore', () => {
    expect(kindsFor('classic')).toEqual(['ipa'])
    expect(kindsFor('sidestore')).toEqual(['ipa'])
  })

  it('names the archive kind for Feather and LiveContainer', () => {
    expect(kindsFor('feather')).toEqual(['ipa'])
    expect(kindsFor('livecontainer')).toEqual(['ipa'])
  })
})

describe('storesFor', () => {
  it('offers PAL alone for a marketplace listing', () => {
    expect(storesFor(['pal'])).toEqual(['pal'])
  })

  it('offers every sideloading client for an ipa listing', () => {
    expect(storesFor(['ipa'])).toEqual(['classic', 'sidestore', 'feather', 'livecontainer'])
  })

  it('offers every client for a listing carrying both kinds', () => {
    expect(storesFor(['pal', 'ipa'])).toEqual(['pal', 'classic', 'sidestore', 'feather', 'livecontainer'])
  })

  it('offers none when the feed said nothing that could be read', () => {
    expect(storesFor([])).toEqual([])
  })
})

describe('clientFor', () => {
  it.each([
    ['pal', 'altstore-pal'],
    ['classic', 'altstore-classic'],
    ['sidestore', 'sidestore'],
    ['feather', 'feather'],
    ['livecontainer', 'livecontainer']
  ] as const)('installs %s with the %s client', (store, client) => {
    expect(clientFor(store)).toBe(client)
  })
})

describe('getModeFor', () => {
  it('adds the source for the AltStore family and SideStore, and sends the app itself to the other two', () => {
    expect(STORE_IDS.map(getModeFor)).toEqual(['source', 'source', 'source', 'install', 'install'])
  })
})

describe('canAddSource', () => {
  const taking = (hasPalApp: boolean, hasOtherApp: boolean) =>
    STORE_IDS.filter((store) => canAddSource(store, { hasPalApp, hasOtherApp }))

  it('gives a source of PAL apps alone to PAL, and to LiveContainer, which never looks', () => {
    expect(taking(true, false)).toEqual(['pal', 'livecontainer'])
  })

  it('gives a source without a PAL app to everyone but PAL', () => {
    expect(taking(false, true)).toEqual(['classic', 'sidestore', 'feather', 'livecontainer'])
  })

  it('gives one that holds both to LiveContainer alone', () => {
    expect(taking(true, true)).toEqual(['livecontainer'])
  })

  it('gives an empty one to every store', () => {
    expect(taking(false, false)).toEqual(STORE_IDS)
  })
})

describe('homeOf', () => {
  it('gives every store an https home, where a reader without it can get it', () => {
    for (const store of STORE_IDS) {
      expect(homeOf(store), store).toMatch(/^https:\/\/[^/]+/)
    }
  })
})
