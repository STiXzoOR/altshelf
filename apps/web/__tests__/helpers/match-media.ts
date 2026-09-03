import { vi } from 'vitest'

/**
 * A `matchMedia` that answers width queries at one width and nothing else.
 *
 * jsdom ships no `matchMedia` at all, so any component reaching for one throws. The temptation is a permissive
 * stub that says yes to everything, and it is a trap: `(pointer: coarse)` then matches, which puts every Base UI
 * primitive into touch mode and stops Escape closing a dialog — a failure that looks like a primitive bug.
 *
 * So a query with no width clause is answered `false`, which is what a desktop browser with no preferences set
 * would say.
 */
export function stubMatchMediaAtWidth(width: number): void {
  vi.stubGlobal('matchMedia', (query: string) => {
    const clauses = [...query.matchAll(/\((min|max)-width:\s*([\d.]+)px\)/g)]

    return {
      matches:
        clauses.length > 0 &&
        clauses.every(([, bound, value]) => (bound === 'min' ? width >= Number(value) : width <= Number(value))),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn()
    }
  })
}
