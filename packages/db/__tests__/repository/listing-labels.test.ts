import { describe, expect, it } from 'vitest'
import { listingLabels } from '../../src/repository/listing-labels.ts'

const APP = { beta: false, kinds: ['ipa'], patreon: null }
const SOURCE = { flags: [], feedNsfw: false }

describe('listingLabels', () => {
  it('reads the source’s flags and its own claim, and the listing’s beta and kinds', () => {
    expect(listingLabels(APP, SOURCE)).toEqual([])
    expect(listingLabels(APP, { ...SOURCE, feedNsfw: true })).toEqual(['mature'])
    expect(listingLabels({ ...APP, beta: true, kinds: ['pal'] }, { ...SOURCE, flags: ['tweaked'] })).toEqual([
      'tweaked',
      'beta',
      'pal-only'
    ])
  })

  it('ignores a kind that is not one of the two', () => {
    expect(listingLabels({ ...APP, kinds: ['pal', 'nonsense'] }, SOURCE)).toEqual(['pal-only'])
  })

  // The parser keeps an empty `patreon` object, because AltStore reads it as "any paying patron".
  it('says Patreon when the feed asks for a pledge, even one with no terms', () => {
    const url = 'https://patreon.com/a'
    expect(listingLabels({ ...APP, patreon: { url, terms: { pledge: 3 } } }, SOURCE)).toEqual(['patreon'])
    expect(listingLabels({ ...APP, patreon: { terms: {} } }, SOURCE)).toEqual(['patreon'])
    expect(listingLabels({ ...APP, patreon: { url, terms: {} } }, SOURCE)).toEqual(['patreon'])
  })

  it('does not say Patreon for a link to a campaign', () => {
    expect(listingLabels({ ...APP, patreon: { url: 'https://patreon.com/a' } }, SOURCE)).toEqual([])
  })
})
