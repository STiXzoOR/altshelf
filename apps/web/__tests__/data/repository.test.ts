import { describe, expect, it } from 'vitest'
import { repository } from '@/data/repository'

describe('the catalogue repository', () => {
  it('answers every question a storefront asks', () => {
    // The seam's whole surface. Another method is a decision rather than an addition: it is what a second
    // implementation would have to satisfy, and what a page is allowed to depend on.
    // `instant` is one: a source's page says which of its news is pinned, and only the catalogue knows when it was
    // read (ADR 0048).
    expect(Object.keys(repository()).toSorted()).toEqual(['app', 'instant', 'listings', 'news', 'source', 'versions'])
  })
})
