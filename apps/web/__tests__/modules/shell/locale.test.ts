import { describe, expect, it } from 'vitest'
import { formatAppCount, formatDate, formatSize } from '@/modules/shell/locale'

/**
 * The three things this milestone puts numbers and dates on screen through.
 *
 * They exist because `docs/patterns/localisation.md` forbids a locale-less `Intl` call, and they are tested here
 * because the storefront review against the published STiX site found one of them wording a gigabyte as
 * "1,076 MB". Milestone 5 replaces this module with `next-intl`'s formatter; these cases are the behaviour that
 * has to survive that.
 */
describe('formatSize', () => {
  it('words a phone-sized download in megabytes', () => {
    expect(formatSize(41_000_000)).toBe('41 MB')
  })

  it('switches to gigabytes once megabytes stop being readable', () => {
    // Provenance is 1,076,407,494 bytes. The reference site says "1.0 GB"; four digits of megabytes is a number a
    // reader has to parse rather than read, and no store shows one.
    expect(formatSize(1_076_407_494)).toBe('1.1 GB')
  })

  it('stays in megabytes right up to the boundary', () => {
    expect(formatSize(999_000_000)).toBe('999 MB')
  })

  it('rounds a gigabyte to one decimal, because the second never matters', () => {
    expect(formatSize(2_500_000_000)).toBe('2.5 GB')
  })
})

describe('formatDate', () => {
  it('writes a date the way the copy does', () => {
    expect(formatDate('2026-01-03T00:00:00.000Z')).toBe('3 January 2026')
  })
})

describe('formatAppCount', () => {
  it('pluralises', () => {
    expect(formatAppCount(1)).toBe('1 app')
    expect(formatAppCount(4)).toBe('4 apps')
  })
})
