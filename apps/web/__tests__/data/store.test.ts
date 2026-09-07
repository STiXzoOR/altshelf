import { beforeEach, describe, expect, it, vi } from 'vitest'
import { currentStore } from '@/data/store'

/**
 * The store a page reads the catalogue for (ADR 0043). It comes from the request's cookie and from nowhere else,
 * and an absent or unreadable cookie is every store, because a reader who has chosen nothing must see everything.
 */

const jar = new Map<string, string>()

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined) })
}))

beforeEach(() => {
  jar.clear()
})

describe('currentStore', () => {
  it('answers the store the cookie names', async () => {
    jar.set('altshelf-store', 'sidestore')
    expect(await currentStore()).toBe('sidestore')
  })

  it('answers every store without a cookie', async () => {
    expect(await currentStore()).toBe('all')
  })

  it('answers every store for a value nobody wrote', async () => {
    jar.set('altshelf-store', 'nonsense')
    expect(await currentStore()).toBe('all')
  })
})
