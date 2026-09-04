import { describe, expect, it } from 'vitest'
import { freeSlug } from '../src/slug.ts'

describe('freeSlug', () => {
  it('slugs the feed name when nobody holds it', () => {
    expect(freeSlug('Delta Source', 'https://delta.example/source.json', new Set())).toBe('delta-source')
  })

  it('adds a numeric suffix on collision, counting from two', () => {
    // The second Delta is the second one; `-1` would read as a mistake.
    expect(freeSlug('Delta', 'https://delta.example/source.json', new Set(['delta']))).toBe('delta-2')
    expect(freeSlug('Delta', 'https://delta.example/source.json', new Set(['delta', 'delta-2']))).toBe('delta-3')
  })

  it('falls back to the host when the name has nothing sluggable in it', () => {
    expect(freeSlug('!!!', 'https://feed.example/source.json', new Set())).toBe('feed-example')
  })
})
