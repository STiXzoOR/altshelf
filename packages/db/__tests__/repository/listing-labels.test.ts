import { describe, expect, it } from 'vitest'
import { catalogLabels, isMatureSource, isUnread, listingLabels } from '../../src/repository/listing-labels.ts'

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

describe('catalogLabels', () => {
  const ROW = { labels: null, flags: [], kinds: ['ipa'] }

  it('answers what the run decided, whatever the carriers are flagged', () => {
    expect(catalogLabels({ ...ROW, labels: ['beta'], flags: ['nsfw'] })).toEqual(['beta'])
    expect(catalogLabels({ ...ROW, labels: [], flags: ['nsfw'] })).toEqual([])
  })

  it('reads the carriers’ joined flags for a row no run has decided', () => {
    expect(catalogLabels({ ...ROW, flags: ['nsfw'], kinds: ['pal'] })).toEqual(['mature', 'pal-only'])
  })
})

describe('isMatureSource', () => {
  it('takes a reviewer’s flag or the feed’s own word, and nothing else', () => {
    expect(isMatureSource({ flags: ['nsfw'], feedNsfw: false })).toBe(true)
    expect(isMatureSource({ flags: [], feedNsfw: true })).toBe(true)
    expect(isMatureSource({ flags: ['tweaked', 'jailbreak'], feedNsfw: false })).toBe(false)
  })
})

describe('isUnread', () => {
  const CHANGED = new Date('2026-09-01T00:00:00.000Z')

  it('is a feed that was read once and whose hash an upgrade has forgotten', () => {
    expect(isUnread({ contentHash: null, lastChangedAt: CHANGED })).toBe(true)
    expect(isUnread({ contentHash: 'abc', lastChangedAt: CHANGED })).toBe(false)
    expect(isUnread({ contentHash: null, lastChangedAt: null })).toBe(false)
  })
})
