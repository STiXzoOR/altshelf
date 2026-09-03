import { describe, expect, it } from 'vitest'
import { contrast, parseTint, readableTint } from '../src/colors.ts'

describe('parseTint', () => {
  it.each([
    ['#1A2B3C', '#1A2B3C'],
    ['1A2B3C', '#1A2B3C'],
    ['#1a2b3c', '#1A2B3C'],
    ['  #1a2b3c  ', '#1A2B3C']
  ])('parses %s to %s', (input, expected) => {
    expect(parseTint(input)).toBe(expected)
  })

  it.each([['#123'], ['#12345'], ['#1234567'], ['rebeccapurple'], ['rgb(1,2,3)'], [''], ['#GGHHII']])(
    'rejects %s',
    (input) => {
      expect(parseTint(input)).toBeNull()
    }
  )
})

describe('readableTint', () => {
  // A brand colour is chosen for a logo. Using it as text on the page background is how tinted headings become
  // unreadable, so it is darkened or lightened until it clears 4.5:1 first.
  it('darkens a pale tint until it is readable on white', () => {
    const adjusted = readableTint('#FFE000', 'light')
    expect(contrast(adjusted, '#FFFFFF')).toBeGreaterThanOrEqual(4.5)
  })

  it('lightens a dark tint until it is readable on the dark background', () => {
    const adjusted = readableTint('#0A0A0A', 'dark')
    expect(contrast(adjusted, '#1C1C1E')).toBeGreaterThanOrEqual(4.5)
  })

  it('leaves a tint that already contrasts alone', () => {
    expect(readableTint('#0000AA', 'light')).toBe('#0000AA')
  })

  it('returns a tint for an unparseable value rather than throwing', () => {
    expect(readableTint('nonsense', 'light')).toMatch(/^#[0-9A-F]{6}$/)
  })
})
