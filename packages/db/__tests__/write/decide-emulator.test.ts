import { describe, expect, it } from 'vitest'
import { decideEmulator } from '../../src/write/decide-emulator.ts'

describe('decideEmulator', () => {
  it('lets a reviewed override win in both directions', () => {
    expect(decideEmulator({ override: true, category: 'games', name: 'Delta' })).toBe(true)
    expect(decideEmulator({ override: false, category: 'games', name: 'PSP emulator' })).toBe(false)
  })

  // Real listings from the snapshot of 2026-12-23.
  it.each([
    ['the name', { name: 'XeniOS (Xbox360 Emulator)' }],
    ['a short form in the name', { name: 'Omega EMU - Retro' }],
    ['the subtitle', { name: 'Provenance', subtitle: 'An iOS Frontend for Multiple Emulators' }],
    [
      'the first sentence of the description',
      {
        name: 'Delta',
        subtitle: 'Classic games in your pocket.',
        description: 'Delta is an all-in-one emulator for iOS and iPadOS. Delta builds upon GBA4iOS.'
      }
    ],
    ['the best known frontend', { name: 'RetroArch' }]
  ])('finds an emulator by %s', (_, listing) => {
    expect(decideEmulator({ category: 'games', ...listing })).toBe(true)
  })

  it('reads no further than the first sentence, where a game says what it is', () => {
    expect(
      decideEmulator({
        category: 'games',
        name: 'Mindustry',
        description: 'A factory-building game.\nAlso runs in an emulator.'
      })
    ).toBe(false)
  })

  it('does not take a port that mentions emulation for an emulator', () => {
    expect(
      decideEmulator({
        category: 'games',
        name: 'ico-pc',
        subtitle: 'A native port of ICO, running from your own disc image rather than emulation.'
      })
    ).toBe(false)
  })

  it('is a question about games only', () => {
    expect(decideEmulator({ category: 'developer', name: 'Terminal emulator' })).toBe(false)
  })
})
