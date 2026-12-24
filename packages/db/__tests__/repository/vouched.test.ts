import { describe, expect, it } from 'vitest'
import { inTiers, inTurns, tierOf } from '../../src/repository/vouched.ts'

/** Whose word stands for a source, which says when it is asked wherever AltShelf chooses for a reader. */
describe('the tier a source is asked in', () => {
  it('is the first for a store’s own source, wherever it was found', () => {
    expect(tierOf({ trust: 'official', origins: ['seed'] })).toBe(0)
    expect(tierOf({ trust: 'official', origins: ['seed', 'altstore-pal-trusted'] })).toBe(0)
  })

  it.each(['altstore-pal-trusted', 'altstore-classic-trusted', 'sidestore-default'])(
    'is the second on %s',
    (origin) => {
      expect(tierOf({ trust: 'unverified', origins: ['seed', origin] })).toBe(1)
    }
  )

  it('is the last for one a list of links names, or one its own developer publishes', () => {
    expect(tierOf({ trust: 'unverified', origins: ['seed', 'altstore-pal-collections', 'ipasearch'] })).toBe(2)
    expect(tierOf({ trust: 'developer', origins: ['submission'] })).toBe(2)
  })

  it('keeps the order inside each', () => {
    const source = (slug: string, origins: string[], trust: 'official' | 'unverified' = 'unverified') => ({
      slug,
      trust,
      origins
    })
    const tiers = inTiers(
      [
        source('a', []),
        source('b', ['sidestore-default']),
        source('c', []),
        source('d', ['altstore-pal-trusted']),
        source('e', [], 'official')
      ],
      (entry) => entry
    )

    expect(tiers.map((tier) => tier.map((entry) => entry.slug))).toEqual([['e'], ['b', 'd'], ['a', 'c']])

    // Where a card takes turns, a store's own source has a turn like the others that are vouched for.
    expect(inTurns(tiers.flat(), (entry) => entry).map((group) => group.map((entry) => entry.slug).toSorted())).toEqual(
      [
        ['b', 'd', 'e'],
        ['a', 'c']
      ]
    )
  })
})
