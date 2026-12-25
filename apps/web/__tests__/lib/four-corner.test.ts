import { describe, expect, it } from 'vitest'
import { fourCornerGradient } from '@/lib/four-corner'

/** Recipe D (redesign §4.3): a ground painted from the colours of the apps on it, the darkest at the bottom left. */
const C1 = 'oklch(0.3 0.12 260)'
const C2 = 'oklch(0.45 0.14 300)'
const C3 = 'oklch(0.6 0.16 20)'
const C4 = 'oklch(0.75 0.1 150)'

const painted = (c1: string, c2: string, c3: string, c4: string): string =>
  [
    `radial-gradient(circle at 3% -50%, ${c4} 20%, transparent 70%)`,
    `radial-gradient(circle at -50% 120%, ${c1} 40%, transparent 80%)`,
    `radial-gradient(circle at 140% -50%, ${c2} 60%, transparent 80%)`,
    `radial-gradient(circle at 62% 100%, ${c3} 50%, transparent 100%)`,
    c1
  ].join(', ')

describe('fourCornerGradient', () => {
  it('sorts the colours darkest first onto bottom-left, top-right, bottom-right and top-left', () => {
    expect(fourCornerGradient([C3, C1, C4, C2])).toBe(painted(C1, C2, C3, C4))
  })

  it('repeats fewer than four colours cyclically', () => {
    expect(fourCornerGradient([C3, C1])).toBe(painted(C1, C3, C1, C3))
    expect(fourCornerGradient([C2])).toBe(painted(C2, C2, C2, C2))
  })

  it('takes the first four of more, so a long list paints what its first apps are', () => {
    expect(fourCornerGradient([C4, C3, C2, C1, 'oklch(0.2 0.1 100)'])).toBe(painted(C1, C2, C3, C4))
  })

  it('is undefined for none', () => {
    expect(fourCornerGradient([])).toBeUndefined()
    expect(fourCornerGradient(['not a colour'])).toBeUndefined()
  })

  it('drops near-black and greys (chroma < 0.02) as Apple does', () => {
    expect(fourCornerGradient(['oklch(0.5 0.01 200)', 'oklch(0.1 0.05 260)', C2])).toBe(painted(C2, C2, C2, C2))
    expect(fourCornerGradient(['oklch(0.5 0 0)'])).toBeUndefined()
  })
})
