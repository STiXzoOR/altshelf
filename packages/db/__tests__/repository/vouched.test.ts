import { describe, expect, it } from 'vitest'
import { inTiers, isVouchedFor } from '../../src/repository/vouched.ts'

/** The sources a store's own list names, which are asked first wherever AltShelf chooses for a reader. */
describe('a source that is vouched for', () => {
  it.each(['altstore-pal-trusted', 'altstore-classic-trusted', 'sidestore-default'])('is on %s', (origin) => {
    expect(isVouchedFor({ trust: 'unverified', origins: ['seed', origin] })).toBe(true)
  })

  it('is a store’s own source, wherever it was found', () => {
    expect(isVouchedFor({ trust: 'official', origins: ['seed'] })).toBe(true)
  })

  it('is not one a list of links names, or one its own developer publishes', () => {
    expect(isVouchedFor({ trust: 'unverified', origins: ['seed', 'altstore-pal-collections', 'ipasearch'] })).toBe(
      false
    )
    expect(isVouchedFor({ trust: 'developer', origins: ['submission'] })).toBe(false)
  })

  it('comes before the rest, and both keep their order', () => {
    const source = (slug: string, origins: string[]) => ({ slug, trust: 'unverified' as const, origins })
    const tiers = inTiers(
      [source('a', []), source('b', ['sidestore-default']), source('c', []), source('d', ['altstore-pal-trusted'])],
      (entry) => entry
    )

    expect(tiers.map((tier) => tier.map((entry) => entry.slug))).toEqual([
      ['b', 'd'],
      ['a', 'c']
    ])
  })
})
